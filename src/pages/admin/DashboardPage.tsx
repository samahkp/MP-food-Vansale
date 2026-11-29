import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  TrendingUp,
  Store,
  Receipt,
  CheckCircle2,
  Package,
  Users,
  ClipboardList,
  ArrowRight,
  RefreshCw
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

export const AdminDashboardPage: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [todaySales, setTodaySales] = useState(0)
  const [totalCreditDues, setTotalCreditDues] = useState(0)
  const [totalExpenses, setTotalExpenses] = useState(0)
  const [netCashToCollect, setNetCashToCollect] = useState(0)
  const [pendingSettlements, setPendingSettlements] = useState<any[]>([])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const today = new Date().toISOString().split('T')[0]

      const [settlementsRes, shopsRes, expensesRes] = await Promise.all([
        supabase
          .from('daily_settlements')
          .select('*, user:profiles(full_name, assigned_route, vehicle_no)')
          .order('created_at', { ascending: false }),
        supabase.from('shops').select('current_balance'),
        supabase.from('expenses').select('amount').eq('expense_date', today)
      ])

      // Calculate KPI metrics from live data
      const allSettlements = settlementsRes.data || []
      const pendings = allSettlements.filter((s: any) => s.status === 'pending')
      setPendingSettlements(pendings)

      const grossToday = allSettlements
        .filter((s: any) => s.settlement_date === today)
        .reduce((sum: number, s: any) => sum + (Number(s.gross_sales_amount) || 0), 0)
      setTodaySales(grossToday)

      const netCash = pendings.reduce(
        (sum: number, s: any) => sum + (Number(s.net_cash_due) || 0),
        0
      )
      setNetCashToCollect(netCash)

      const totalDues = (shopsRes.data || []).reduce(
        (sum: number, sh: any) => sum + (Number(sh.current_balance) || 0),
        0
      )
      setTotalCreditDues(totalDues)

      const fieldExpenses = (expensesRes.data || []).reduce(
        (sum: number, e: any) => sum + (Number(e.amount) || 0),
        0
      )
      setTotalExpenses(fieldExpenses)
    } catch (err: any) {
      console.error('Dashboard fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-500 gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Loading live company overview...</p>
      </div>
    )
  }

  const stats = [
    {
      title: "Today's Gross Sales",
      value: `₹ ${todaySales.toLocaleString('en-IN')}`,
      change: "Live daily route sales",
      icon: TrendingUp,
      color: "bg-emerald-500",
      textColor: "text-emerald-700",
      bgColor: "bg-emerald-50",
    },
    {
      title: "Total Market Credit Dues",
      value: `₹ ${totalCreditDues.toLocaleString('en-IN')}`,
      change: "Across retail khata accounts",
      icon: Store,
      color: "bg-amber-500",
      textColor: "text-amber-700",
      bgColor: "bg-amber-50",
    },
    {
      title: "Today's Field Expenses",
      value: `₹ ${totalExpenses.toLocaleString('en-IN')}`,
      change: "Fuel, Food & Vehicle",
      icon: Receipt,
      color: "bg-rose-500",
      textColor: "text-rose-700",
      bgColor: "bg-rose-50",
    },
    {
      title: "Net Cash to Collect",
      value: `₹ ${netCashToCollect.toLocaleString('en-IN')}`,
      change: `${pendingSettlements.length} settlements pending`,
      icon: CheckCircle2,
      color: "bg-blue-500",
      textColor: "text-blue-700",
      bgColor: "bg-blue-50",
    },
  ]

  return (
    <div className="space-y-6">
      {/* Top Header & Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Overview</h1>
          <p className="text-sm text-slate-500">
            Welcome back! Monitor daily food dispatches, sales collections, and credit dues.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/assignments"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition"
          >
            <ClipboardList className="w-4 h-4" />
            Dispatch Stock
          </Link>
          <Link
            to="/admin/products"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
          >
            <Package className="w-4 h-4" />
            Products
          </Link>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon
          return (
            <div
              key={idx}
              className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {stat.title}
                </span>
                <div className={`p-2 rounded-xl ${stat.bgColor} ${stat.textColor}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 mt-2">{stat.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{stat.change}</p>
            </div>
          )
        })}
      </div>

      {/* Quick Action Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/admin/credit-shops"
          className="p-5 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <Store className="w-6 h-6 text-emerald-200" />
            <ArrowRight className="w-5 h-5 text-emerald-200 group-hover:translate-x-1 transition" />
          </div>
          <h3 className="font-bold text-lg mt-3">Shop Credit Ledger</h3>
          <p className="text-xs text-emerald-100 mt-1">
            Check outstanding shop balances and approve market credit collections.
          </p>
        </Link>

        <Link
          to="/admin/settlements"
          className="p-5 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 text-white shadow-sm hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition" />
          </div>
          <h3 className="font-bold text-lg mt-3">Daily Checkout Queue</h3>
          <p className="text-xs text-slate-300 mt-1">
            Verify sales rep end-of-day submissions, returned stock & cash handovers.
          </p>
        </Link>

        <Link
          to="/admin/users"
          className="p-5 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <Users className="w-6 h-6 text-blue-200" />
            <ArrowRight className="w-5 h-5 text-blue-200 group-hover:translate-x-1 transition" />
          </div>
          <h3 className="font-bold text-lg mt-3">Routes & Vehicles</h3>
          <p className="text-xs text-blue-100 mt-1">
            Manage field sales team, assign vehicle numbers and target sales areas.
          </p>
        </Link>
      </div>

      {/* Pending Daily Settlements Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Today's Settlement Submissions</h2>
            <p className="text-xs text-slate-500">
              End-of-day sales, returns, and cash collected by sales reps awaiting checkout
            </p>
          </div>
          <Link
            to="/admin/settlements"
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Sales Rep / Route</th>
                <th className="px-6 py-3">Allocated vs Sold</th>
                <th className="px-6 py-3">Returns</th>
                <th className="px-6 py-3">Gross Sales</th>
                <th className="px-6 py-3">Credit (Net)</th>
                <th className="px-6 py-3">Expenses</th>
                <th className="px-6 py-3">Net Cash Handover</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {pendingSettlements.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-slate-400 text-xs">
                    No pending checkout settlements right now.
                  </td>
                </tr>
              ) : (
                pendingSettlements.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900">{item.user?.full_name || 'Driver'}</p>
                      <p className="text-xs text-slate-500">
                        📍 {item.user?.assigned_route || 'Route'} • 🚐 {item.user?.vehicle_no || 'Vehicle'}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-slate-900">{item.gross_sales_amount > 0 ? 'Active' : '0'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        ₹ {item.total_return_expense_amount || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      ₹ {Number(item.gross_sales_amount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <span className="text-rose-600 block">- ₹{item.credit_given_amount || 0} (Given)</span>
                      <span className="text-emerald-600 block">+ ₹{item.credit_collected_amount || 0} (Recv)</span>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-rose-600">
                      - ₹ {item.total_expense_amount || 0}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-extrabold text-emerald-700 text-base">
                        ₹ {Number(item.net_cash_due || 0).toLocaleString('en-IN')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <Link
                        to="/admin/settlements"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                      >
                        Verify & Checkout
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
