import React, { useState, useEffect } from 'react'
import { useAuth } from '../../hooks/useAuth'
import {
  CheckCircle2,
  Plus,
  Trash2,
  DollarSign,
  Coins,
  Sparkles,
  AlertOctagon
} from 'lucide-react'
import { Select } from '../../components/common/Select'
import { supabase } from '../../lib/supabase'

interface ItemEntry {
  productId: string
  name: string
  unitPrice: number
  commissionPerUnit: number
  allocatedQty: number
  soldQty: number
  returnQty: number
}

interface ExpenseEntry {
  id: string
  category: string
  amount: number
  notes: string
}

export const DailyEntryPage: React.FC = () => {
  const { profile } = useAuth()
  const [assignmentId, setAssignmentId] = useState<string | null>(null)
  const [items, setItems] = useState<ItemEntry[]>([])

  // Return Expense Details
  const [returnReason, setReturnReason] = useState('Expired / Stale Bread from Shops')
  const [returnNotes, setReturnNotes] = useState('')

  // Credit given & collected today
  const [creditGivenToday, setCreditGivenToday] = useState<number>(0)
  const [creditCollectedToday, setCreditCollectedToday] = useState<number>(0)

  // Daily expenses list
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([])
  const [newExpCategory, setNewExpCategory] = useState('Fuel')
  const [newExpAmount, setNewExpAmount] = useState('')
  const [newExpNotes, setNewExpNotes] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Fetch today's assignment for this logged-in driver from Supabase
  useEffect(() => {
    const fetchDailyAssignment = async () => {
      if (!profile?.id) return
      try {
        const today = new Date().toISOString().split('T')[0]
        const { data } = await supabase
          .from('assignments')
          .select('*, items:assignment_items(*, product:products(*))')
          .eq('user_id', profile.id)
          .eq('assignment_date', today)
          .order('created_at', { ascending: false })
          .limit(1)

        if (data && data.length > 0) {
          setAssignmentId(data[0].id)
          if (data[0].items) {
            const mapped = data[0].items.map((i: any) => ({
              productId: i.product_id,
              name: i.product?.name || 'Item',
              unitPrice: i.unit_price,
              commissionPerUnit: i.product?.commission_per_unit || 0,
              allocatedQty: i.allocated_qty,
              soldQty: 0,
              returnQty: 0,
            }))
            setItems(mapped)
          }
        }
      } catch (err) {
        console.error('Daily entry fetch error:', err)
      }
    }

    fetchDailyAssignment()
  }, [profile?.id])

  const handleQtyChange = (
    index: number,
    field: 'soldQty' | 'returnQty',
    val: number
  ) => {
    const updated = [...items]
    const numericVal = Math.max(0, isNaN(val) ? 0 : val)
    updated[index][field] = numericVal
    setItems(updated)
  }

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newExpAmount || parseFloat(newExpAmount) <= 0) return

    setExpenses([
      ...expenses,
      {
        id: Date.now().toString(),
        category: newExpCategory,
        amount: parseFloat(newExpAmount),
        notes: newExpNotes,
      },
    ])
    setNewExpAmount('')
    setNewExpNotes('')
  }

  const handleRemoveExpense = (id: string) => {
    setExpenses(expenses.filter((e) => e.id !== id))
  }

  // Calculations
  const grossSales = items.reduce((sum, item) => sum + item.soldQty * item.unitPrice, 0)
  const totalEarnedCash = items.reduce(
    (sum, item) => sum + item.soldQty * item.commissionPerUnit,
    0
  )
  const totalUnitsSold = items.reduce((sum, item) => sum + item.soldQty, 0)
  const totalReturnUnits = items.reduce((sum, item) => sum + item.returnQty, 0)

  // Assigned product stock does NOT depend on returns (Allocated - Sold)
  const totalUnsoldStock = items.reduce(
    (sum, item) => sum + Math.max(0, item.allocatedQty - item.soldQty),
    0
  )

  // RETURN EXPENSE: Total monetary value of returned products (Rate * Return Qty)
  const totalReturnExpense = items.reduce(
    (sum, item) => sum + item.returnQty * item.unitPrice,
    0
  )

  const totalCashExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0)

  // Total Expenses = Daily Field Cash Expenses + Product Return Expenses (Rate * Return Qty)
  const totalAllExpenses = totalCashExpenses + totalReturnExpense

  // Net Cash Handover to Company Cashier (Sales - Credit Given + Credit Collected - Total Expenses)
  const netCashHandover =
    grossSales - creditGivenToday + creditCollectedToday - totalAllExpenses

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile?.id) return

    setSubmitting(true)
    try {
      const today = new Date().toISOString().split('T')[0]

      // 1. Insert daily settlement
      const { data: settleData, error: settleErr } = await supabase
        .from('daily_settlements')
        .insert({
          assignment_id: assignmentId,
          user_id: profile.id,
          settlement_date: today,
          gross_sales_amount: grossSales,
          credit_given_amount: creditGivenToday,
          credit_collected_amount: creditCollectedToday,
          total_expense_amount: totalCashExpenses,
          total_return_expense_amount: totalReturnExpense,
          total_combined_expense_amount: totalAllExpenses,
          return_reason: returnReason,
          total_commission_earned: totalEarnedCash,
          net_cash_due: netCashHandover,
          status: 'pending',
          user_notes: returnNotes,
        })
        .select()
        .single()

      if (settleErr) throw settleErr

      // 2. Insert settlement items
      if (settleData && items.length > 0) {
        const itemRows = items.map((i) => ({
          settlement_id: settleData.id,
          product_id: i.productId,
          allocated_qty: i.allocatedQty,
          sold_qty: i.soldQty,
          return_qty: i.returnQty,
          balance_qty: Math.max(0, i.allocatedQty - i.soldQty),
          unit_price: i.unitPrice,
          total_amount: i.soldQty * i.unitPrice,
          return_expense_amount: i.returnQty * i.unitPrice,
          commission_per_unit: i.commissionPerUnit,
          earned_cash: i.soldQty * i.commissionPerUnit,
        }))

        await supabase.from('settlement_items').insert(itemRows)
      }

      // 3. Insert expenses
      if (settleData && expenses.length > 0) {
        const expRows = expenses.map((exp) => ({
          settlement_id: settleData.id,
          user_id: profile.id,
          vehicle_no: profile.vehicle_no,
          expense_date: today,
          category: exp.category,
          amount: exp.amount,
          description: exp.notes,
        }))

        await supabase.from('expenses').insert(expRows)
      }

      setSubmitted(true)
    } catch (err: any) {
      console.error('Settlement submit error:', err)
      alert('Error submitting settlement: ' + err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">End-of-Day Checkout & Settlement</h1>
          <p className="text-sm text-slate-500">
            Reconcile quantities sold, manage returns as operational expense, track driver earnings, and settle company cash.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-700">
          <span>Date: <strong>{new Date().toLocaleDateString('en-IN')}</strong></span>
          <span>•</span>
          <span>Vehicle: <strong>{profile?.vehicle_no || 'KL-07-AB-1234'}</strong></span>
        </div>
      </div>

      {/* Motivational Earned Cash Banner for Driver */}
      <div className="bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 p-5 rounded-2xl text-white shadow-lg shadow-emerald-700/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center font-bold text-emerald-200">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-emerald-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Your Daily Commission Earnings</span>
            </div>
            <p className="text-2xl sm:text-3xl font-black mt-0.5">
              ₹ {totalEarnedCash.toLocaleString('en-IN')}{' '}
              <span className="text-sm font-semibold text-emerald-200">Earned Cash</span>
            </p>
            <p className="text-xs text-emerald-100">
              Generated from selling <strong>{totalUnitsSold}</strong> packets along your route today!
            </p>
          </div>
        </div>

        <div className="p-3 bg-white/10 rounded-xl border border-white/20 text-right sm:block hidden">
          <span className="text-[11px] text-emerald-200 block uppercase font-bold">Personal Take-Home</span>
          <p className="text-lg font-black text-emerald-200 mt-0.5">₹ {totalEarnedCash}</p>
          <span className="text-[10px] text-emerald-100">Added to your monthly payroll</span>
        </div>
      </div>

      {submitted && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
          <div>
            <p className="font-bold">Daily settlement successfully submitted!</p>
            <p className="text-xs text-emerald-700">
              Your report has been queued for Super Admin checkout. You earned ₹{totalEarnedCash} in commission. Unsold assigned load: {totalUnsoldStock} pkts. Total expenses: ₹{totalAllExpenses.toLocaleString('en-IN')} (Field: ₹{totalCashExpenses} + Returns: ₹{totalReturnExpense} for {totalReturnUnits} pkts). Please hand over company net cash of ₹{netCashHandover.toLocaleString('en-IN')}.
            </p>
          </div>
        </div>
      )}

      {/* Itemized Sales, Returns, Balance & EARNED CASH Form */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">1. Product Quantities, Returns & Earned Cash</h2>
            <p className="text-xs text-slate-500">
              Enter sold and returned quantities to calculate your personal earnings and return expense value
            </p>
          </div>
          <span className="text-xs text-rose-700 font-bold bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
            Returns Itemized as Expense
          </span>
        </div>

        {/* Mobile View: Touch-Friendly Product Settlement Cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {items.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              No stock allocated for your vehicle today. Once management dispatches inventory, your items will appear here.
            </div>
          ) : (
            items.map((item, idx) => {
            // Assigned product balance does NOT depend on returns (Allocated - Sold)
            const balance = item.allocatedQty - item.soldQty
            const lineTotal = item.soldQty * item.unitPrice
            const lineEarnedCash = item.soldQty * item.commissionPerUnit
            // Return is calculated as rate * product qty returned and added to expense
            const lineReturnExpense = item.returnQty * item.unitPrice
            const hasDiscrepancy = item.soldQty > item.allocatedQty

            return (
              <div key={item.productId} className="p-4 space-y-3">
                {/* Header: Product name & price */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm leading-tight">{item.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Price: ₹{item.unitPrice} • Comm: +₹{item.commissionPerUnit.toFixed(1)}/pkt
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold text-xs flex-shrink-0">
                    Load: {item.allocatedQty} pkts
                  </span>
                </div>

                {/* Touch Inputs: Sold Qty & Return Qty */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl">
                    <label className="block text-[11px] font-bold text-emerald-800 mb-1">
                      Sold Qty (From Load)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={item.allocatedQty}
                      value={item.soldQty === 0 ? '' : item.soldQty}
                      placeholder="0"
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.trim()
                        const parsed = raw === '' ? 0 : parseInt(raw, 10)
                        handleQtyChange(idx, 'soldQty', isNaN(parsed) ? 0 : parsed)
                      }}
                      className="w-full px-2 py-1.5 text-center font-black text-lg bg-white border border-emerald-300 rounded-lg text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs placeholder:text-slate-300"
                    />
                  </div>

                  <div className="p-3 bg-rose-50/60 border border-rose-200 rounded-xl">
                    <label className="block text-[11px] font-bold text-rose-800 mb-1">
                      Return Qty (Shop Loss)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={item.returnQty === 0 ? '' : item.returnQty}
                      placeholder="0"
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.trim()
                        const parsed = raw === '' ? 0 : parseInt(raw, 10)
                        handleQtyChange(idx, 'returnQty', isNaN(parsed) ? 0 : parsed)
                      }}
                      className="w-full px-2 py-1.5 text-center font-black text-lg bg-white border border-rose-300 rounded-lg text-rose-900 focus:outline-none focus:ring-2 focus:ring-rose-500 shadow-xs placeholder:text-slate-300"
                    />
                  </div>
                </div>

                {/* Live Badges for Earned Cash, Return Expense & Unsold Assigned Stock */}
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="bg-emerald-50 border border-emerald-200/80 p-2 rounded-xl text-center">
                    <span className="text-[10px] text-emerald-700 block font-semibold">You Earned</span>
                    <span className="font-black text-emerald-800 text-sm">
                      +₹{lineEarnedCash.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="bg-rose-50 border border-rose-200/80 p-2 rounded-xl text-center">
                    <span className="text-[10px] text-rose-700 block font-semibold">Return Exp.</span>
                    <span className="font-bold text-rose-700 text-xs">
                      {lineReturnExpense > 0 ? `-₹${lineReturnExpense}` : '₹0'}
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 p-2 rounded-xl text-center">
                    <span className="text-[10px] text-slate-500 block font-medium">Unsold Load</span>
                    <span
                      className={`font-bold text-xs ${
                        hasDiscrepancy
                          ? 'text-rose-600'
                          : balance === 0
                          ? 'text-slate-600'
                          : 'text-blue-600'
                      }`}
                    >
                      {balance} pkts
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                  <span>Gross Sales:</span>
                  <span className="font-bold text-slate-900 text-sm">₹{lineTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            )
          }))}

          {/* Mobile Footer Totals */}
          <div className="p-4 bg-slate-50/90 border-t border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 font-medium">Gross Product Sales:</span>
              <span className="font-black text-slate-900 text-sm">₹{grossSales.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-rose-700 font-medium">Total Return Expense:</span>
              <span className="font-black text-rose-700 text-sm">- ₹{totalReturnExpense.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-200">
              <span className="text-emerald-800 font-bold uppercase text-xs">Driver Earned Commission:</span>
              <span className="font-black text-emerald-700 text-base">₹{totalEarnedCash.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Desktop View: Full Table (hidden on mobile phones) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Product Name</th>
                <th className="px-4 py-3 text-right">Selling Price</th>
                <th className="px-4 py-3 text-center">Allocated</th>
                <th className="px-4 py-3 text-center">Sold Qty</th>
                <th className="px-4 py-3 text-center">Return Qty</th>
                <th className="px-4 py-3 text-right text-rose-700">Return Expense (Rate × Qty)</th>
                <th className="px-4 py-3 text-center">Unsold Stock (Allocated - Sold)</th>
                <th className="px-4 py-3 text-right text-emerald-700">Earned Cash</th>
                <th className="px-5 py-3 text-right">Gross Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-400 text-xs">
                    No stock allocated for today yet. Products assigned to your vehicle will appear here automatically.
                  </td>
                </tr>
              ) : (
                items.map((item, idx) => {
                // Assigned product does not depend on returns
                const balance = item.allocatedQty - item.soldQty
                const lineTotal = item.soldQty * item.unitPrice
                const lineEarnedCash = item.soldQty * item.commissionPerUnit
                // Return is calculated as rate * product qty returned
                const lineReturnExpense = item.returnQty * item.unitPrice
                const hasDiscrepancy = item.soldQty > item.allocatedQty

                return (
                  <tr key={item.productId} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{item.name}</td>
                    <td className="px-4 py-3.5 text-right font-medium text-slate-600">
                      ₹{item.unitPrice}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-slate-700">
                      {item.allocatedQty}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <input
                        type="number"
                        min="0"
                        max={item.allocatedQty}
                        value={item.soldQty === 0 ? '' : item.soldQty}
                        placeholder="0"
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const raw = e.target.value.trim()
                          const parsed = raw === '' ? 0 : parseInt(raw, 10)
                          handleQtyChange(idx, 'soldQty', isNaN(parsed) ? 0 : parsed)
                        }}
                        className="w-16 px-2 py-1 text-center font-bold bg-emerald-50 border border-emerald-300 rounded-lg text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder:text-slate-300"
                      />
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <input
                        type="number"
                        min="0"
                        value={item.returnQty === 0 ? '' : item.returnQty}
                        placeholder="0"
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const raw = e.target.value.trim()
                          const parsed = raw === '' ? 0 : parseInt(raw, 10)
                          handleQtyChange(idx, 'returnQty', isNaN(parsed) ? 0 : parsed)
                        }}
                        className="w-16 px-2 py-1 text-center font-semibold bg-rose-50 border border-rose-300 rounded-lg text-rose-900 focus:outline-none focus:ring-2 focus:ring-rose-500 placeholder:text-slate-300"
                      />
                    </td>
                    {/* Return Expense Column */}
                    <td className="px-4 py-3.5 text-right">
                      {lineReturnExpense > 0 ? (
                        <span className="font-bold text-rose-600 text-xs bg-rose-50 px-2 py-1 rounded-md border border-rose-200">
                          - ₹{lineReturnExpense}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold">
                      <span
                        className={`px-2 py-1 rounded-md text-xs ${
                          hasDiscrepancy
                            ? 'bg-rose-100 text-rose-700'
                            : balance === 0
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {balance} pkts
                      </span>
                    </td>
                    {/* User Earned Cash Column */}
                    <td className="px-4 py-3.5 text-right">
                      <span className="font-extrabold text-emerald-700 text-sm bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        ₹{lineEarnedCash.toLocaleString('en-IN')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                      ₹{lineTotal.toLocaleString('en-IN')}
                    </td>
                  </tr>
                )
              }))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
              <tr>
                <td colSpan={5} className="px-5 py-3 text-right font-bold">
                  Totals:
                </td>
                <td className="px-4 py-3 text-right text-rose-600 font-extrabold text-sm bg-rose-50/50">
                  - ₹{totalReturnExpense.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 text-center text-slate-700 text-xs font-bold">
                  {totalUnsoldStock} pkts unsold
                </td>
                <td className="px-4 py-3 text-right text-emerald-700 font-black text-base bg-emerald-50/50">
                  ₹{totalEarnedCash.toLocaleString('en-IN')}
                </td>
                <td className="px-5 py-3 text-right text-slate-900 font-black text-base">
                  ₹{grossSales.toLocaleString('en-IN')}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* 2. DEDICATED RETURN AS EXPENSE SECTION */}
      <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-rose-200/80 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-rose-950">2. Stock Returns Managed as Expense</h2>
              <p className="text-xs text-rose-700">
                Damaged packets, expired/stale bakery stock, or shop credit replacements tracked as return expenses
              </p>
            </div>
          </div>

          <div className="p-3 bg-white rounded-xl border border-rose-200 text-right">
            <span className="text-[10px] uppercase font-bold text-rose-600 block">Total Return Expense</span>
            <span className="text-2xl font-black text-rose-700">- ₹ {totalReturnExpense.toLocaleString('en-IN')}</span>
            <span className="text-[11px] text-slate-500 block font-medium">({totalReturnUnits} returned packets)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Select
              label="Primary Reason for Returns *"
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              options={[
                { value: 'Expired / Stale Bread from Shops', label: 'Expired / Stale Bread from Shops (Credit Replacement)' },
                { value: 'Transit Damage / Crushed Packets', label: 'Transit Damage / Crushed Packets' },
                { value: 'Near Expiry / Unsold Returns', label: 'Near Expiry / Unsold Returns' },
                { value: 'Shop Quality Discrepancy', label: 'Shop Quality Discrepancy' },
                { value: 'Other Return', label: 'Other' },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-rose-950 mb-1">
              Return Audit Notes & Shop Details
            </label>
            <input
              type="text"
              placeholder="e.g. 5 stale bread from Krishna Stores, 5 damaged in van"
              value={returnNotes}
              onChange={(e) => setReturnNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-rose-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>
        </div>
      </div>

      {/* Grid: 3. Shop Credits & 4. Daily Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Shop Credits Section */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">3. Route Shop Credits</h2>
            <span className="text-xs text-slate-500">Affects company cash handover</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Credit Given Today (Goods given on credit):
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  min="0"
                  value={creditGivenToday}
                  onChange={(e) => setCreditGivenToday(parseFloat(e.target.value) || 0)}
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-rose-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Deducted from cash handover</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Credit Collected Today (Old pending dues received in cash):
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  min="0"
                  value={creditCollectedToday}
                  onChange={(e) => setCreditCollectedToday(parseFloat(e.target.value) || 0)}
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-emerald-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Added to cash handover</p>
            </div>
          </div>
        </div>

        {/* Daily Cash Expenses Section */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-1">
            <h2 className="text-base font-bold text-slate-900">4. Daily Expenses (Field + Return Loss)</h2>
            <span className="text-xs font-semibold text-slate-600">
              Field: <strong className="text-rose-600">₹{totalCashExpenses}</strong> • Return Exp: <strong className="text-rose-600">₹{totalReturnExpense}</strong> (Total: <strong className="text-rose-700 font-bold">₹{totalAllExpenses}</strong>)
            </span>
          </div>

          {/* Add expense form - responsive for mobile */}
          <form onSubmit={handleAddExpense} className="flex flex-col sm:flex-row gap-2">
            <div className="grid grid-cols-2 sm:flex gap-2 flex-1">
              <div className="w-full sm:w-[150px]">
                <Select
                  inputSize="sm"
                  value={newExpCategory}
                  onChange={(e) => setNewExpCategory(e.target.value)}
                  options={[
                    { value: 'Fuel', label: 'Fuel' },
                    { value: 'Vehicle Repair', label: 'Vehicle Repair' },
                    { value: 'Food', label: 'Food / Tea' },
                    { value: 'Toll', label: 'Toll' },
                    { value: 'Petty Cash', label: 'Petty Cash' },
                    { value: 'Other', label: 'Other' },
                  ]}
                />
              </div>
              <input
                type="number"
                placeholder="Amount (₹)"
                value={newExpAmount}
                onChange={(e) => setNewExpAmount(e.target.value)}
                className="w-full sm:w-28 px-2.5 py-2 sm:py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Notes (e.g. petrol)..."
                value={newExpNotes}
                onChange={(e) => setNewExpNotes(e.target.value)}
                className="flex-1 px-2.5 py-2 sm:py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
              />
              <button
                type="submit"
                className="px-4 py-2 sm:py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1 flex-shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </form>

          {/* Expense items list */}
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
              >
                <div>
                  <span className="font-semibold text-slate-900">{exp.category}</span>
                  {exp.notes && <span className="text-slate-500 ml-1.5">({exp.notes})</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-rose-600">- ₹{exp.amount}</span>
                  <button
                    onClick={() => handleRemoveExpense(exp.id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Final Financial Reconciliation Card with Return Expense Separately Listed */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xl">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-emerald-400" />
          End of Day Financial Cash & Loss Reconciliation
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
          <div className="p-3 bg-white/5 rounded-xl border border-white/10">
            <span className="text-xs text-slate-400 font-medium">Gross Product Sales</span>
            <p className="text-base font-bold text-white mt-0.5">₹{grossSales.toLocaleString('en-IN')}</p>
          </div>

          {/* Separately added Return Expense */}
          <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/30">
            <span className="text-xs text-rose-300 font-bold block flex items-center gap-1">
              <AlertOctagon className="w-3 h-3 text-rose-400" /> (-) Return Expense
            </span>
            <p className="text-base font-bold text-rose-400 mt-0.5">- ₹{totalReturnExpense.toLocaleString('en-IN')}</p>
            <span className="text-[10px] text-rose-200">Wastage / Returns Loss</span>
          </div>

          <div className="p-3 bg-white/5 rounded-xl border border-white/10">
            <span className="text-xs text-rose-300 font-medium">(-) Credit Given</span>
            <p className="text-base font-bold text-rose-400 mt-0.5">- ₹{creditGivenToday.toLocaleString('en-IN')}</p>
          </div>

          <div className="p-3 bg-white/5 rounded-xl border border-white/10">
            <span className="text-xs text-emerald-300 font-medium">(+) Credit Collected</span>
            <p className="text-base font-bold text-emerald-400 mt-0.5">+ ₹{creditCollectedToday.toLocaleString('en-IN')}</p>
          </div>

          <div className="p-3 bg-white/5 rounded-xl border border-white/10">
            <span className="text-xs text-rose-300 font-medium">(-) Fuel/Food Expenses</span>
            <p className="text-base font-bold text-rose-400 mt-0.5">- ₹{totalCashExpenses.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pt-4 border-t border-white/10 gap-4">
          <div>
            <span className="text-xs text-emerald-400 uppercase font-bold tracking-wider">
              Exact Company Cash to Hand Over
            </span>
            <p className="text-3xl font-black text-white mt-1">
              ₹ {netCashHandover.toLocaleString('en-IN')}
            </p>
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || items.length === 0}
            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/20 text-sm flex items-center justify-center gap-2 transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Submitting Day Settlement...' : 'Submit Day Settlement for Checkout'}
          </button>
        </div>
      </div>
    </div>
  )
}
