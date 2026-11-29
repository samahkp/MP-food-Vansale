import React, { useState, useEffect } from 'react'
import {
  CheckCircle2,
  Check,
  Coins,
  AlertOctagon
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

interface SettleItem {
  name: string
  allocated: number
  sold: number
  returned: number
  balance: number
  price: number
  commission: number
  returnExpense: number
}

interface SettlementRecord {
  id: string
  repName: string
  route: string
  vehicle: string
  date: string
  allocatedTotal: number
  soldTotal: number
  returnTotal: number
  returnExpenseTotal: number
  returnReason: string
  grossSales: number
  commissionEarned: number
  creditGiven: number
  creditCollected: number
  expenses: number
  netCashDue: number
  cashReceived: number
  status: 'pending' | 'verified' | 'rejected'
  items: SettleItem[]
}

export const AdminSettlementsPage: React.FC = () => {
  const [settlements, setSettlements] = useState<SettlementRecord[]>([])

  const fetchSettlements = async () => {
    try {
      const { data, error } = await supabase
        .from('daily_settlements')
        .select(`
          *,
          user:profiles(full_name, assigned_route, vehicle_no),
          items:settlement_items(*, product:products(name))
        `)
        .order('created_at', { ascending: false })

      if (error) {
        console.warn('Error fetching settlements:', error.message)
      } else if (data) {
        const mapped: SettlementRecord[] = data.map((s: any) => ({
          id: s.id,
          repName: s.user?.full_name || 'Driver',
          route: s.user?.assigned_route || 'Route',
          vehicle: s.user?.vehicle_no || 'Vehicle',
          date: s.settlement_date || 'Today',
          allocatedTotal: (s.items || []).reduce((acc: number, i: any) => acc + (i.allocated_qty || 0), 0),
          soldTotal: (s.items || []).reduce((acc: number, i: any) => acc + (i.sold_qty || 0), 0),
          returnTotal: (s.items || []).reduce((acc: number, i: any) => acc + (i.return_qty || 0), 0),
          returnExpenseTotal: Number(s.total_return_expense_amount || 0),
          returnReason: s.return_reason || 'Standard returns',
          grossSales: Number(s.gross_sales_amount || 0),
          commissionEarned: Number(s.total_commission_earned || 0),
          creditGiven: Number(s.credit_given_amount || 0),
          creditCollected: Number(s.credit_collected_amount || 0),
          expenses: Number(s.total_expense_amount || 0),
          netCashDue: Number(s.net_cash_due || 0),
          cashReceived: Number(s.cash_collected_received ?? s.net_cash_due ?? 0),
          status: s.status,
          items: (s.items || []).map((i: any) => ({
            name: i.product?.name || 'Item',
            allocated: i.allocated_qty,
            sold: i.sold_qty,
            returned: i.return_qty,
            balance: i.balance_qty,
            price: i.unit_price,
            commission: i.commission_per_unit || 0,
            returnExpense: i.return_expense_amount || 0,
          }))
        }))
        setSettlements(mapped)
      }
    } catch (err: any) {
      console.error('Fetch error:', err)
    }
  }

  useEffect(() => {
    fetchSettlements()
  }, [])

  const [selectedSettlement, setSelectedSettlement] = useState<SettlementRecord | null>(null)
  const [successToast, setSuccessToast] = useState<string | null>(null)

  const handleVerify = async (id: string) => {
    await supabase.from('daily_settlements').update({ status: 'verified' }).eq('id', id)
    setSettlements(
      settlements.map((s) => (s.id === id ? { ...s, status: 'verified' } : s))
    )
    if (selectedSettlement?.id === id) {
      setSelectedSettlement({ ...selectedSettlement, status: 'verified' })
    }
    setSuccessToast('Settlement verified and marked as settled!')
    setTimeout(() => setSuccessToast(null), 3500)
  }

  const handleReject = async (id: string) => {
    await supabase.from('daily_settlements').update({ status: 'rejected' }).eq('id', id)
    setSettlements(
      settlements.map((s) => (s.id === id ? { ...s, status: 'rejected' } : s))
    )
    if (selectedSettlement?.id === id) {
      setSelectedSettlement({ ...selectedSettlement, status: 'rejected' })
    }
    setSuccessToast('Settlement rejected and returned to rep for review.')
    setTimeout(() => setSuccessToast(null), 3500)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Daily Checkout & Settlements</h1>
        <p className="text-sm text-slate-500">
          Verify end-of-day sales, return expenses, driver earned commissions, and company cash handovers.
        </p>
      </div>

      {successToast && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
          <p className="font-semibold text-xs">{successToast}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Settlement Queue List */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
            Submissions Queue ({settlements.length})
          </h2>

          <div className="space-y-2.5">
            {settlements.map((s) => {
              const isSelected = selectedSettlement?.id === s.id
              return (
                <div
                  key={s.id}
                  onClick={() => setSelectedSettlement(s)}
                  className={`p-4 rounded-2xl border cursor-pointer transition ${
                    isSelected
                      ? 'bg-emerald-50/70 border-emerald-300 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-slate-900 text-sm">{s.repName}</span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                        s.status === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 mb-2">
                    📍 {s.route} • 🚐 {s.vehicle}
                  </p>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                    <span className="text-rose-600 font-semibold flex items-center gap-1">
                      <AlertOctagon className="w-3.5 h-3.5" /> Return Exp: ₹{s.returnExpenseTotal}
                    </span>
                    <span className="font-black text-slate-900 text-sm">
                      Cash: ₹{s.netCashDue.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right: Detailed Inspection Card */}
        {selectedSettlement ? (
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{selectedSettlement.repName}</h2>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase ${
                      selectedSettlement.status === 'verified'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {selectedSettlement.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Route: <strong>{selectedSettlement.route}</strong> • Vehicle: <strong>{selectedSettlement.vehicle}</strong>
                </p>
              </div>

              {selectedSettlement.status === 'pending' && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleReject(selectedSettlement.id)}
                    className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleVerify(selectedSettlement.id)}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    Approve & Settle Day
                  </button>
                </div>
              )}
            </div>

            {/* Reconciliation KPI Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 bg-slate-50 p-4 rounded-xl border border-slate-200/70 text-xs">
              <div>
                <span className="text-[11px] font-semibold text-slate-500 block">Gross Sales</span>
                <span className="text-sm font-extrabold text-slate-900">
                  ₹{selectedSettlement.grossSales.toLocaleString('en-IN')}
                </span>
              </div>
              {/* Return Expense KPI */}
              <div>
                <span className="text-[11px] font-bold text-rose-600 block flex items-center gap-1">
                  <AlertOctagon className="w-3 h-3" /> Return Exp
                </span>
                <span className="text-sm font-extrabold text-rose-600">
                  - ₹{selectedSettlement.returnExpenseTotal.toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-emerald-700 block flex items-center gap-1">
                  <Coins className="w-3 h-3" /> Driver Comm
                </span>
                <span className="text-sm font-extrabold text-emerald-700">
                  ₹{selectedSettlement.commissionEarned.toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-rose-500 block">(-) Credit Given</span>
                <span className="text-sm font-extrabold text-rose-600">
                  - ₹{selectedSettlement.creditGiven.toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-emerald-600 block">(+) Credit Recv</span>
                <span className="text-sm font-extrabold text-emerald-700">
                  + ₹{selectedSettlement.creditCollected.toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-rose-500 block">(-) Fuel/Food</span>
                <span className="text-sm font-extrabold text-rose-600">
                  - ₹{selectedSettlement.expenses.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Return Reason Banner */}
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-900">
              <AlertOctagon className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Return Loss Reason: <span className="font-normal">{selectedSettlement.returnReason}</span></p>
                <p className="text-[11px] text-rose-700 mt-0.5">
                  {selectedSettlement.returnTotal} total units returned with monetary expense value of ₹{selectedSettlement.returnExpenseTotal}.
                </p>
              </div>
            </div>

            {/* Net Cash Collected Card */}
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                  Total Cash Received from Driver
                </span>
                <p className="text-2xl font-black text-emerald-900 mt-0.5">
                  ₹ {selectedSettlement.netCashDue.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs font-semibold text-blue-700">Unsold Assigned Load:</span>
                <p className="font-bold text-slate-900 text-sm">
                  {selectedSettlement.allocatedTotal - selectedSettlement.soldTotal} pkts back to depot
                </p>
                <span className="text-[11px] text-rose-600 block">
                  {selectedSettlement.returnTotal} pkts shop returns (₹{selectedSettlement.returnExpenseTotal} loss)
                </span>
              </div>
            </div>

            {/* Itemized Audit Table */}
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Itemized Dispatched vs Sold vs Unsold Load & Returns (Expense Loss)
              </h3>
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Product</th>
                      <th className="px-3 py-2.5 text-center">Allocated</th>
                      <th className="px-3 py-2.5 text-center">Sold</th>
                      <th className="px-3 py-2.5 text-center text-blue-700">Unsold Load</th>
                      <th className="px-3 py-2.5 text-center">Returned</th>
                      <th className="px-4 py-2.5 text-right text-rose-700">Return Expense</th>
                      <th className="px-3 py-2.5 text-right text-emerald-700">Driver Earned</th>
                      <th className="px-4 py-2.5 text-right">Gross Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {selectedSettlement.items.map((it, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{it.name}</td>
                        <td className="px-3 py-2.5 text-center">{it.allocated}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-slate-900">{it.sold}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-blue-600">
                          {it.allocated - it.sold} pkts
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold text-rose-700">
                          {it.returned > 0 ? `${it.returned} pkts` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-rose-600">
                          {it.returnExpense > 0 ? `- ₹${it.returnExpense}` : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-extrabold text-emerald-700">
                          + ₹{(it.sold * it.commission).toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-slate-900">
                          ₹{(it.sold * it.price).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400">
            Select a settlement submission on the left to inspect and verify.
          </div>
        )}
      </div>
    </div>
  )
}
