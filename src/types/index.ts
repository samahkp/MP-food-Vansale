export type UserRole = 'super_admin' | 'user'

export interface UserProfile {
  id: string
  full_name: string
  email: string
  role: UserRole
  phone?: string | null
  assigned_route?: string | null
  vehicle_no?: string | null
  vehicle_type?: string | null
  base_salary?: number | null // Monthly base salary in ₹
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface Product {
  id: string
  name: string
  sku?: string | null
  category: string
  unit_price: number
  cost_price: number
  commission_per_unit: number // Admin-set commission per unit sold (e.g. ₹2.00)
  current_stock: number
  unit_type: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface Shop {
  id: string
  name: string
  owner_name?: string | null
  phone?: string | null
  address?: string | null
  route_area: string
  current_balance: number
  credit_limit: number
  created_by?: string | null
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export type AssignmentStatus = 'assigned' | 'submitted' | 'settled'

export interface AssignmentItem {
  id?: string
  assignment_id?: string
  product_id: string
  allocated_qty: number
  unit_price: number
  commission_per_unit?: number
  product?: Product
}

export interface Assignment {
  id: string
  user_id: string
  assignment_date: string
  vehicle_no?: string | null
  route_area?: string | null
  status: AssignmentStatus
  created_by?: string | null
  notes?: string | null
  created_at?: string
  updated_at?: string
  user?: UserProfile
  items?: AssignmentItem[]
}

export type SettlementStatus = 'draft' | 'pending' | 'verified' | 'rejected'

export interface SettlementItem {
  id?: string
  settlement_id?: string
  product_id: string
  allocated_qty: number
  sold_qty: number
  return_qty: number
  balance_qty: number // Unsold assigned load: allocated_qty - sold_qty (does NOT depend on returns)
  unit_price: number
  total_amount: number
  return_expense_amount?: number // Rate * Return Qty (unit_price * return_qty), managed as an expense
  commission_per_unit?: number // Commission per unit in ₹
  earned_cash?: number // Sold Qty * Commission per unit
  product?: Product
}

export interface DailySettlement {
  id: string
  assignment_id: string
  user_id: string
  settlement_date: string
  gross_sales_amount: number
  credit_given_amount: number
  credit_collected_amount: number
  total_expense_amount: number // Field cash expenses (Fuel, Food, Toll, etc.)
  total_return_expense_amount?: number // Product return expenses: sum(rate * return_qty)
  total_combined_expense_amount?: number // total_expense_amount + total_return_expense_amount
  return_reason?: string | null // Reason for return: 'Expired/Stale', 'Transit Damage', etc.
  total_commission_earned?: number // Total commission earned by salesperson for the day
  net_cash_due: number // gross_sales - credit_given + credit_collected - total_combined_expense_amount
  cash_collected_received?: number
  cash_discrepancy?: number
  status: SettlementStatus
  verified_by?: string | null
  verified_at?: string | null
  user_notes?: string | null
  admin_notes?: string | null
  created_at?: string
  updated_at?: string
  user?: UserProfile
  assignment?: Assignment
  items?: SettlementItem[]
}

export type CreditTransactionType = 'given' | 'collected'

export interface CreditTransaction {
  id: string
  shop_id: string
  user_id: string
  settlement_id?: string | null
  transaction_date: string
  type: CreditTransactionType
  amount: number
  notes?: string | null
  created_at?: string
  shop?: Shop
  user?: UserProfile
}

export type ExpenseCategory =
  | 'Fuel'
  | 'Vehicle Repair'
  | 'Food'
  | 'Toll'
  | 'Petty Cash'
  | 'Stock Return / Wastage'
  | 'Other'

export interface Expense {
  id: string
  settlement_id?: string | null
  user_id: string
  vehicle_no?: string | null
  expense_date: string
  category: ExpenseCategory
  amount: number
  description?: string | null
  receipt_url?: string | null
  created_at?: string
}

export interface SalaryRecord {
  id: string
  user_id: string
  user_name: string
  route: string
  vehicle_no?: string | null
  month_year: string
  base_salary: number
  total_units_sold: number
  total_commission_earned: number
  deductions: number
  net_payable: number
  status: 'pending' | 'approved' | 'paid'
  paid_date?: string | null
  payment_method?: string | null
  notes?: string | null
}
