-- ==============================================================================
-- MP FOODS ERP - MASTER DATABASE SCHEMA & MIGRATION SCRIPT
-- Copy and paste this ENTIRE script into Supabase SQL Editor and click RUN.
-- ==============================================================================

-- 1. PROFILES TABLE (Extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role text not null check (role in ('super_admin', 'user')),
  phone text,
  assigned_route text,
  vehicle_no text,
  vehicle_type text,
  base_salary numeric(10,2) default 0,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. PRODUCTS MASTER TABLE
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text,
  category text not null,
  unit_price numeric(10,2) not null,
  cost_price numeric(10,2) not null default 0,
  commission_per_unit numeric(10,2) not null default 0,
  current_stock integer not null default 0,
  unit_type text not null default 'packet',
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. SHOPS / CUSTOMERS TABLE (Credit tracking)
create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_name text,
  phone text,
  address text,
  route_area text not null,
  current_balance numeric(10,2) default 0,
  credit_limit numeric(10,2) default 5000,
  created_by uuid references public.profiles(id),
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 4. DAILY VEHICLE LOAD ASSIGNMENTS
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  assignment_date date not null default current_date,
  vehicle_no text,
  route_area text,
  status text not null default 'assigned' check (status in ('assigned', 'submitted', 'settled')),
  created_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 5. ASSIGNMENT ITEMS (Products loaded into the van)
create table if not exists public.assignment_items (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  product_id uuid not null references public.products(id),
  allocated_qty integer not null default 0,
  unit_price numeric(10,2) not null,
  commission_per_unit numeric(10,2) default 0
);

-- 6. DAILY SETTLEMENTS (End of day checkout by driver)
create table if not exists public.daily_settlements (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid references public.assignments(id),
  user_id uuid not null references public.profiles(id),
  settlement_date date not null default current_date,
  gross_sales_amount numeric(10,2) default 0,
  credit_given_amount numeric(10,2) default 0,
  credit_collected_amount numeric(10,2) default 0,
  total_expense_amount numeric(10,2) default 0,
  total_return_expense_amount numeric(10,2) default 0,
  total_combined_expense_amount numeric(10,2) default 0,
  return_reason text,
  total_commission_earned numeric(10,2) default 0,
  net_cash_due numeric(10,2) default 0,
  cash_collected_received numeric(10,2),
  cash_discrepancy numeric(10,2),
  status text not null default 'draft' check (status in ('draft', 'pending', 'verified', 'rejected')),
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  user_notes text,
  admin_notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 7. SETTLEMENT ITEMS (Sold, returned, unsold breakdown)
create table if not exists public.settlement_items (
  id uuid primary key default gen_random_uuid(),
  settlement_id uuid not null references public.daily_settlements(id) on delete cascade,
  product_id uuid not null references public.products(id),
  allocated_qty integer default 0,
  sold_qty integer default 0,
  return_qty integer default 0,
  balance_qty integer default 0,
  unit_price numeric(10,2) not null,
  total_amount numeric(10,2) default 0,
  return_expense_amount numeric(10,2) default 0,
  commission_per_unit numeric(10,2) default 0,
  earned_cash numeric(10,2) default 0
);

-- 8. CREDIT TRANSACTIONS (Given to shop or collected from shop)
create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  settlement_id uuid references public.daily_settlements(id),
  transaction_date date not null default current_date,
  type text not null check (type in ('given', 'collected')),
  amount numeric(10,2) not null,
  notes text,
  created_at timestamptz default now()
);

-- 9. FIELD EXPENSES (Fuel, food, repair, toll)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  settlement_id uuid references public.daily_settlements(id),
  user_id uuid not null references public.profiles(id),
  vehicle_no text,
  expense_date date not null default current_date,
  category text not null,
  amount numeric(10,2) not null,
  description text,
  receipt_url text,
  created_at timestamptz default now()
);

-- 10. MONTHLY SALARY RECORDS
create table if not exists public.salary_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  month_year text not null,
  base_salary numeric(10,2) default 0,
  total_units_sold integer default 0,
  total_commission_earned numeric(10,2) default 0,
  deductions numeric(10,2) default 0,
  net_payable numeric(10,2) default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid')),
  paid_date date,
  payment_method text,
  notes text,
  created_at timestamptz default now()
);

-- ==============================================================================
-- AUTOMATION TRIGGER: Auto-create Profile when a User signs up via Auth
-- ==============================================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'user')
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.shops enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_items enable row level security;
alter table public.daily_settlements enable row level security;
alter table public.settlement_items enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.expenses enable row level security;
alter table public.salary_records enable row level security;

-- Open policies for authenticated users (SELECT, INSERT, UPDATE, DELETE)
drop policy if exists "Authenticated users full access to profiles" on public.profiles;
create policy "Authenticated users full access to profiles" on public.profiles for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users full access to products" on public.products;
create policy "Authenticated users full access to products" on public.products for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users full access to shops" on public.shops;
create policy "Authenticated users full access to shops" on public.shops for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users full access to assignments" on public.assignments;
create policy "Authenticated users full access to assignments" on public.assignments for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users full access to assignment_items" on public.assignment_items;
create policy "Authenticated users full access to assignment_items" on public.assignment_items for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users full access to daily_settlements" on public.daily_settlements;
create policy "Authenticated users full access to daily_settlements" on public.daily_settlements for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users full access to settlement_items" on public.settlement_items;
create policy "Authenticated users full access to settlement_items" on public.settlement_items for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users full access to credit_transactions" on public.credit_transactions;
create policy "Authenticated users full access to credit_transactions" on public.credit_transactions for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users full access to expenses" on public.expenses;
create policy "Authenticated users full access to expenses" on public.expenses for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users full access to salary_records" on public.salary_records;
create policy "Authenticated users full access to salary_records" on public.salary_records for all to authenticated using (true) with check (true);

-- ==============================================================================
-- INITIAL PRODUCTS SEED (Real MP Foods Bakery Catalogue)
-- ==============================================================================
insert into public.products (name, category, unit_price, cost_price, commission_per_unit, current_stock, unit_type)
values
  ('Premium Milk Bread (400g)', 'Breads', 40.00, 28.00, 2.00, 450, 'packet'),
  ('Whole Wheat Atta Bread (400g)', 'Breads', 45.00, 31.00, 2.00, 320, 'packet'),
  ('Butter Sweet Buns (6pk)', 'Buns', 35.00, 22.00, 1.50, 280, 'packet'),
  ('Crispy Wheat Rusk (200g)', 'Rusk & Cookies', 45.00, 29.00, 2.50, 500, 'packet'),
  ('Rich Plum Cake (250g)', 'Cakes', 65.00, 42.00, 4.00, 190, 'box'),
  ('Tea Toast Pack (300g)', 'Rusk & Cookies', 30.00, 19.00, 1.50, 350, 'packet'),
  ('Cream Roll Assorted (4pk)', 'Snacks', 25.00, 15.00, 1.00, 210, 'packet')
on conflict do nothing;
