import React, { useState, useEffect } from 'react'
import {
  Truck,
  Search,
  RefreshCw
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import type { Expense } from '../../types'

export const AdminExpensesPage: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)

  const fetchExpenses = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .order('expense_date', { ascending: false })

      if (error) {
        console.warn('Error fetching expenses:', error.message)
      } else if (data) {
        setExpenses(data as Expense[])
      }
    } catch (err: any) {
      console.error('Fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExpenses()
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-500 gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Loading vehicle & field expenses...</p>
      </div>
    )
  }

  const [categoryFilter, setCategoryFilter] = useState('All')
  const [search, setSearch] = useState('')

  const categories = ['All', 'Fuel', 'Vehicle Repair', 'Food', 'Toll', 'Petty Cash', 'Other']

  const filteredExpenses = expenses.filter((e) => {
    const matchesCat = categoryFilter === 'All' || e.category === categoryFilter
    const matchesSearch =
      (e.vehicle_no && e.vehicle_no.toLowerCase().includes(search.toLowerCase())) ||
      (e.description && e.description.toLowerCase().includes(search.toLowerCase()))
    return matchesCat && matchesSearch
  })

  const totalExpenseAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0)
  const fuelTotal = expenses.filter((e) => e.category === 'Fuel').reduce((sum, e) => sum + e.amount, 0)
  const vehicleRepairTotal = expenses.filter((e) => e.category === 'Vehicle Repair').reduce((sum, e) => sum + e.amount, 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Field & Vehicle Expense Audit</h1>
        <p className="text-sm text-slate-500">
          Track daily operational expenses, fuel costs, and maintenance breakdown per vehicle.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Logged Expenses
          </span>
          <p className="text-2xl font-black text-slate-900 mt-1">
            ₹ {totalExpenseAmount.toLocaleString('en-IN')}
          </p>
          <span className="text-xs text-slate-400 font-medium">All categories filtered</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Fuel Costs (Petrol / Diesel)
          </span>
          <p className="text-2xl font-black text-rose-600 mt-1">
            ₹ {fuelTotal.toLocaleString('en-IN')}
          </p>
          <span className="text-xs text-slate-400 font-medium">Major vehicle operational expense</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Vehicle Repairs & Maintenance
          </span>
          <p className="text-2xl font-black text-amber-700 mt-1">
            ₹ {vehicleRepairTotal.toLocaleString('en-IN')}
          </p>
          <span className="text-xs text-slate-400 font-medium">Service, tyres & oil</span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                categoryFilter === c
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search vehicle no, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3">Vehicle Details</th>
                <th className="px-6 py-3">Description / Purpose</th>
                <th className="px-6 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-xs">
                    No field or vehicle expenses recorded yet. Field expenses submitted during driver settlements will appear here.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-6 py-3.5 text-xs font-medium text-slate-500">
                    {exp.expense_date}
                  </td>
                  <td className="px-6 py-3.5">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-bold ${
                        exp.category === 'Fuel'
                          ? 'bg-blue-50 text-blue-700'
                          : exp.category === 'Vehicle Repair'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {exp.category}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-slate-400" />
                    {exp.vehicle_no || 'N/A'}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-600">
                    {exp.description || '—'}
                  </td>
                  <td className="px-6 py-3.5 text-right font-extrabold text-rose-600">
                    - ₹{exp.amount.toLocaleString('en-IN')}
                  </td>
                </tr>
              )))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
              <tr>
                <td colSpan={4} className="px-6 py-3 text-right">
                  Total Filtered Expenses:
                </td>
                <td className="px-6 py-3 text-right font-black text-rose-600 text-base">
                  ₹{totalExpenseAmount.toLocaleString('en-IN')}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}
