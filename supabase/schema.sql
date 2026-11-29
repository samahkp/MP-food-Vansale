-- ==============================================================================
-- MP FOODS MANAGING APP - POSTGRESQL / SUPABASE DATABASE SCHEMA
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. USER PROFILES TABLE (Linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'user')) DEFAULT 'user',
    phone TEXT,
    assigned_route TEXT,
    vehicle_no TEXT,
    vehicle_type TEXT,
    base_salary NUMERIC(10, 2) DEFAULT 0.00, -- Monthly base salary
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. PRODUCTS CATALOG TABLE (Includes Admin Commission per Unit)
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    sku TEXT UNIQUE,
    category TEXT DEFAULT 'Bakery',
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    cost_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    commission_per_unit NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- Commission earned by sales rep per unit sold
    current_stock INTEGER NOT NULL DEFAULT 0 CHECK (current_stock >= 0),
    unit_type TEXT NOT NULL DEFAULT 'packet',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. SHOPS (CREDIT CUSTOMERS & LEDGER) TABLE
CREATE TABLE IF NOT EXISTS public.shops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    owner_name TEXT,
    phone TEXT,
    address TEXT,
    route_area TEXT NOT NULL,
    current_balance NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- Running amount shop owes MP Foods
    credit_limit NUMERIC(10, 2) DEFAULT 10000.00,
    created_by UUID REFERENCES public.profiles(id),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. DAILY ASSIGNMENTS TABLE (DISPATCH SHEET)
CREATE TABLE IF NOT EXISTS public.assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    assignment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    vehicle_no TEXT,
    route_area TEXT,
    status TEXT NOT NULL CHECK (status IN ('assigned', 'submitted', 'settled')) DEFAULT 'assigned',
    created_by UUID REFERENCES public.profiles(id),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. ASSIGNMENT ITEMS TABLE (QUANTITIES DISPATCHED)
CREATE TABLE IF NOT EXISTS public.assignment_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    allocated_qty INTEGER NOT NULL CHECK (allocated_qty >= 0),
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. DAILY SETTLEMENTS TABLE (END-OF-DAY RECONCILIATION WITH RETURN EXPENSE)
CREATE TABLE IF NOT EXISTS public.daily_settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID UNIQUE NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    settlement_date DATE NOT NULL DEFAULT CURRENT_DATE,
    gross_sales_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    credit_given_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    credit_collected_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_expense_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- Field cash expenses (Fuel, Food, Toll, Vehicle repair)
    total_return_expense_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- Return Expense: sum(rate * return_qty)
    total_combined_expense_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- Total expenses: total_expense_amount + total_return_expense_amount
    return_reason TEXT, -- 'Expired/Stale', 'Transit Damage', 'Unsold Return'
    total_commission_earned NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- Commission earned by sales rep today
    net_cash_due NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- Cash handover: gross_sales - credit_given + credit_collected - total_combined_expense_amount
    cash_collected_received NUMERIC(10, 2) DEFAULT 0.00,
    cash_discrepancy NUMERIC(10, 2) DEFAULT 0.00,
    status TEXT NOT NULL CHECK (status IN ('draft', 'pending', 'verified', 'rejected')) DEFAULT 'pending',
    verified_by UUID REFERENCES public.profiles(id),
    verified_at TIMESTAMPTZ,
    user_notes TEXT,
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. SETTLEMENT ITEMS TABLE (ITEMIZED SOLD, RETURN, BALANCE, RETURN EXPENSE & EARNED CASH)
CREATE TABLE IF NOT EXISTS public.settlement_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    settlement_id UUID NOT NULL REFERENCES public.daily_settlements(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    allocated_qty INTEGER NOT NULL DEFAULT 0,
    sold_qty INTEGER NOT NULL DEFAULT 0 CHECK (sold_qty >= 0),
    return_qty INTEGER NOT NULL DEFAULT 0 CHECK (return_qty >= 0),
    balance_qty INTEGER NOT NULL DEFAULT 0 CHECK (balance_qty >= 0), -- Unsold assigned stock: allocated_qty - sold_qty (does NOT depend on returns)
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    return_expense_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- Return Expense: rate * return_qty (unit_price * return_qty)
    commission_per_unit NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    earned_cash NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- Driver earned cash: sold_qty * commission_per_unit
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. CREDIT TRANSACTIONS TABLE (CREDIT GIVEN & COLLECTED PER SHOP)
CREATE TABLE IF NOT EXISTS public.credit_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id),
    settlement_id UUID REFERENCES public.daily_settlements(id) ON DELETE SET NULL,
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    type TEXT NOT NULL CHECK (type IN ('given', 'collected')),
    amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. EXPENSES TABLE (DAILY PETTY & VEHICLE EXPENSES)
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    settlement_id UUID REFERENCES public.daily_settlements(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES public.profiles(id),
    vehicle_no TEXT,
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    category TEXT NOT NULL CHECK (category IN ('Fuel', 'Vehicle Repair', 'Food', 'Toll', 'Petty Cash', 'Stock Return / Wastage', 'Other')),
    amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    description TEXT,
    receipt_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. SALARY & COMMISSION PAYOUTS TABLE
CREATE TABLE IF NOT EXISTS public.salary_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    month_year TEXT NOT NULL, -- e.g. '2026-11'
    base_salary NUMERIC(10, 2) DEFAULT 0.00,
    total_commission NUMERIC(10, 2) DEFAULT 0.00,
    deductions NUMERIC(10, 2) DEFAULT 0.00,
    net_salary NUMERIC(10, 2) NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('draft', 'approved', 'paid')) DEFAULT 'draft',
    paid_date DATE,
    payment_method TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- TRIGGERS & FUNCTIONS
-- ==============================================================================

-- Auto-update updated_at timestamp function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_modtime
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_products_modtime
    BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_shops_modtime
    BEFORE UPDATE ON public.shops
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_assignments_modtime
    BEFORE UPDATE ON public.assignments
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_settlements_modtime
    BEFORE UPDATE ON public.daily_settlements
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_salary_payouts_modtime
    BEFORE UPDATE ON public.salary_payouts
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Automatically calculate Settlement Item values (Assigned stock does NOT depend on returns)
CREATE OR REPLACE FUNCTION public.handle_settlement_item_calc()
RETURNS TRIGGER AS $$
BEGIN
    NEW.total_amount = NEW.sold_qty * NEW.unit_price;
    -- Assigned product unsold stock = allocated_qty - sold_qty (does NOT depend on returns)
    NEW.balance_qty = GREATEST(0, NEW.allocated_qty - NEW.sold_qty);
    -- Return Expense = rate * product return qty
    NEW.return_expense_amount = NEW.return_qty * NEW.unit_price;
    -- Driver Earned Cash = sold_qty * commission_per_unit
    NEW.earned_cash = NEW.sold_qty * NEW.commission_per_unit;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_calc_settlement_item ON public.settlement_items;
CREATE TRIGGER trg_calc_settlement_item
    BEFORE INSERT OR UPDATE ON public.settlement_items
    FOR EACH ROW EXECUTE FUNCTION public.handle_settlement_item_calc();

-- Automatically calculate Daily Settlement total expenses & net cash handover
CREATE OR REPLACE FUNCTION public.handle_daily_settlement_totals()
RETURNS TRIGGER AS $$
BEGIN
    -- Total combined expenses = field expenses + return expense loss
    NEW.total_combined_expense_amount = COALESCE(NEW.total_expense_amount, 0) + COALESCE(NEW.total_return_expense_amount, 0);
    -- Net cash handover = sales - credit given + credit collected - total expenses
    NEW.net_cash_due = COALESCE(NEW.gross_sales_amount, 0) - COALESCE(NEW.credit_given_amount, 0) + COALESCE(NEW.credit_collected_amount, 0) - NEW.total_combined_expense_amount;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_calc_daily_settlement_totals ON public.daily_settlements;
CREATE TRIGGER trg_calc_daily_settlement_totals
    BEFORE INSERT OR UPDATE ON public.daily_settlements
    FOR EACH ROW EXECUTE FUNCTION public.handle_daily_settlement_totals();

-- Automatically sync Shop balance when credit transaction is inserted or deleted
CREATE OR REPLACE FUNCTION public.sync_shop_balance()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        IF (NEW.type = 'given') THEN
            UPDATE public.shops
            SET current_balance = current_balance + NEW.amount
            WHERE id = NEW.shop_id;
        ELSIF (NEW.type = 'collected') THEN
            UPDATE public.shops
            SET current_balance = current_balance - NEW.amount
            WHERE id = NEW.shop_id;
        END IF;
    ELSIF (TG_OP = 'DELETE') THEN
        IF (OLD.type = 'given') THEN
            UPDATE public.shops
            SET current_balance = current_balance - OLD.amount
            WHERE id = OLD.shop_id;
        ELSIF (OLD.type = 'collected') THEN
            UPDATE public.shops
            SET current_balance = current_balance + OLD.amount
            WHERE id = OLD.shop_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_shop_balance ON public.credit_transactions;
CREATE TRIGGER trg_sync_shop_balance
    AFTER INSERT OR DELETE ON public.credit_transactions
    FOR EACH ROW EXECUTE FUNCTION public.sync_shop_balance();

-- Automatic Profile Creation on Supabase Auth Sign Up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, role, phone, assigned_route, vehicle_no, vehicle_type, base_salary)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
        NEW.raw_user_meta_data->>'phone',
        NEW.raw_user_meta_data->>'assigned_route',
        NEW.raw_user_meta_data->>'vehicle_no',
        NEW.raw_user_meta_data->>'vehicle_type',
        COALESCE((NEW.raw_user_meta_data->>'base_salary')::NUMERIC, 0.00)
    )
    ON CONFLICT (id) DO UPDATE
    SET 
        full_name = EXCLUDED.full_name,
        role = COALESCE(EXCLUDED.role, profiles.role),
        assigned_route = COALESCE(EXCLUDED.assigned_route, profiles.assigned_route),
        vehicle_no = COALESCE(EXCLUDED.vehicle_no, profiles.vehicle_no),
        vehicle_type = COALESCE(EXCLUDED.vehicle_type, profiles.vehicle_type),
        base_salary = COALESCE(EXCLUDED.base_salary, profiles.base_salary);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_payouts ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is super_admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'super_admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles Policies
DROP POLICY IF EXISTS "Profiles readable by authenticated users" ON public.profiles;
CREATE POLICY "Profiles readable by authenticated users"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Super admin can insert or update profiles" ON public.profiles;
CREATE POLICY "Super admin can insert or update profiles"
    ON public.profiles FOR ALL
    TO authenticated
    USING (public.is_admin() OR auth.uid() = id);

-- Products Policies
DROP POLICY IF EXISTS "Products readable by authenticated users" ON public.products;
CREATE POLICY "Products readable by authenticated users"
    ON public.products FOR SELECT
    TO authenticated
    USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Products managed by super admin only" ON public.products;
CREATE POLICY "Products managed by super admin only"
    ON public.products FOR ALL
    TO authenticated
    USING (public.is_admin());

-- Shops Policies
DROP POLICY IF EXISTS "Shops readable by authenticated users" ON public.shops;
CREATE POLICY "Shops readable by authenticated users"
    ON public.shops FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Shops creatable by authenticated users" ON public.shops;
CREATE POLICY "Shops creatable by authenticated users"
    ON public.shops FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Shops updatable by admin or creator" ON public.shops;
CREATE POLICY "Shops updatable by admin or creator"
    ON public.shops FOR UPDATE
    TO authenticated
    USING (public.is_admin() OR created_by = auth.uid());

-- Assignments Policies
DROP POLICY IF EXISTS "Users can read own assignments, Admin can read all" ON public.assignments;
CREATE POLICY "Users can read own assignments, Admin can read all"
    ON public.assignments FOR SELECT
    TO authenticated
    USING (public.is_admin() OR user_id = auth.uid());

-- Assignment Items Policies
DROP POLICY IF EXISTS "Users read assignment items, Admin manages all" ON public.assignment_items;
CREATE POLICY "Users read assignment items, Admin manages all"
    ON public.assignment_items FOR SELECT
    TO authenticated
    USING (
        public.is_admin() OR 
        EXISTS (
            SELECT 1 FROM public.assignments 
            WHERE assignments.id = assignment_items.assignment_id 
            AND assignments.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Assignment items managed by super admin" ON public.assignment_items;
CREATE POLICY "Assignment items managed by super admin"
    ON public.assignment_items FOR ALL
    TO authenticated
    USING (public.is_admin());

-- Daily Settlements Policies
DROP POLICY IF EXISTS "Users can read own settlements, Admin manages all" ON public.daily_settlements;
CREATE POLICY "Users can read own settlements, Admin manages all"
    ON public.daily_settlements FOR SELECT
    TO authenticated
    USING (public.is_admin() OR user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own settlements" ON public.daily_settlements;
CREATE POLICY "Users can insert own settlements"
    ON public.daily_settlements FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users can update draft settlements, Admin can verify" ON public.daily_settlements;
CREATE POLICY "Users can update draft settlements, Admin can verify"
    ON public.daily_settlements FOR UPDATE
    TO authenticated
    USING (public.is_admin() OR (user_id = auth.uid() AND status IN ('draft', 'pending')));

-- Settlement Items Policies
DROP POLICY IF EXISTS "Users and admin read settlement items" ON public.settlement_items;
CREATE POLICY "Users and admin read settlement items"
    ON public.settlement_items FOR SELECT
    TO authenticated
    USING (
        public.is_admin() OR 
        EXISTS (
            SELECT 1 FROM public.daily_settlements 
            WHERE daily_settlements.id = settlement_items.settlement_id 
            AND daily_settlements.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users and admin can insert settlement items" ON public.settlement_items;
CREATE POLICY "Users and admin can insert settlement items"
    ON public.settlement_items FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_admin() OR 
        EXISTS (
            SELECT 1 FROM public.daily_settlements 
            WHERE daily_settlements.id = settlement_items.settlement_id 
            AND daily_settlements.user_id = auth.uid()
        )
    );

-- Credit Transactions Policies
DROP POLICY IF EXISTS "Users read own transactions, Admin reads all" ON public.credit_transactions;
CREATE POLICY "Users read own transactions, Admin reads all"
    ON public.credit_transactions FOR SELECT
    TO authenticated
    USING (public.is_admin() OR user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert credit transactions" ON public.credit_transactions;
CREATE POLICY "Users can insert credit transactions"
    ON public.credit_transactions FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- Expenses Policies
DROP POLICY IF EXISTS "Users read own expenses, Admin reads all" ON public.expenses;
CREATE POLICY "Users read own expenses, Admin reads all"
    ON public.expenses FOR SELECT
    TO authenticated
    USING (public.is_admin() OR user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own expenses" ON public.expenses;
CREATE POLICY "Users can insert own expenses"
    ON public.expenses FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- Salary Payouts Policies
DROP POLICY IF EXISTS "Users can read own salary payouts, Admin manages all" ON public.salary_payouts;
CREATE POLICY "Users can read own salary payouts, Admin manages all"
    ON public.salary_payouts FOR SELECT
    TO authenticated
    USING (public.is_admin() OR user_id = auth.uid());

DROP POLICY IF EXISTS "Salary payouts managed by super admin only" ON public.salary_payouts;
CREATE POLICY "Salary payouts managed by super admin only"
    ON public.salary_payouts FOR ALL
    TO authenticated
    USING (public.is_admin());
