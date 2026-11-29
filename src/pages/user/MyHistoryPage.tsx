import React, { useState, useEffect } from 'react'
import { CheckCircle2, Clock, Truck, MapPin, Coins, AlertOctagon } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../lib/supabase'

export const UserHistoryPage: React.FC = () => {
  const { profile } = useAuth()
  const [historyData, setHistoryData] = useState<any[]>([])

  useEffect(() => {
    const fetchHistory = async () => {
      if (!profile?.id) return
      try {
        const { data } = await supabase
          .from('daily_settlements')
          .select('*')
          .eq('user_id', profile.id)
          .order('settlement_date', { ascending: false })

        if (data) {
          const mapped = data.map((s: any) => ({
            id: s.id,
            date: s.settlement_date,
            route: profile?.assigned_route || 'My Route',
            vehicle: profile?.vehicle_no || 'Vehicle',
            allocatedQty: 0,
            soldQty: 0,
            returnQty: 0,
            returnExpense: Number(s.total_return_expense_amount || 0),
            earnedCommission: Number(s.total_commission_earned || 0),
            grossSales: Number(s.gross_sales_amount || 0),
            creditGiven: Number(s.credit_given_amount || 0),
            creditCollected: Number(s.credit_collected_amount || 0),
            expenses: Number(s.total_expense_amount || 0),
            netCash: Number(s.net_cash_due || 0),
            status: s.status,
          }))
          setHistoryData(mapped)
        }
      } catch (err) {
        console.error('Fetch history error:', err)
      }
    }
    fetchHistory()
  }, [profile?.id])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Settlement & Earnings History</h1>
        <p className="text-sm text-slate-500">
          View your past daily runs, product sales, return expenses, commission earned, and admin checkout status.
        </p>
      </div>

      <div className="space-y-4">
        {historyData.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-500 text-sm">
            No settlement history found yet. Past submitted settlements and commission payouts will appear here.
          </div>
        ) : (
          historyData.map((h) => (
          <div
            key={h.id}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-base">{h.date}</span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                    h.status === 'verified'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {h.status === 'verified' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                  )}
                  {h.status}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {h.route}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-slate-400" />
                  {h.vehicle}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-500 block">Sold / Allocated</span>
                <p className="font-bold text-slate-900 text-sm mt-0.5">
                  {h.soldQty} <span className="font-normal text-slate-400">/ {h.allocatedQty} pkts</span>
                </p>
                <span className="text-[11px] text-blue-700">({h.allocatedQty - h.soldQty} pkts unsold load)</span>
              </div>

              {/* Personal Earned Commission */}
              <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl">
                <span className="text-emerald-800 font-bold uppercase text-[10px] block flex items-center gap-1">
                  <Coins className="w-3 h-3 text-emerald-600" /> Earned Cash
                </span>
                <p className="font-black text-emerald-800 text-base mt-0.5">
                  + ₹{h.earnedCommission}
                </p>
                <span className="text-[10px] text-emerald-600">Your Commission</span>
              </div>

              {/* Return Expense Loss */}
              <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl">
                <span className="text-rose-800 font-bold uppercase text-[10px] block flex items-center gap-1">
                  <AlertOctagon className="w-3 h-3 text-rose-600" /> Return Expense
                </span>
                <p className="font-black text-rose-700 text-base mt-0.5">
                  - ₹{h.returnExpense}
                </p>
                <span className="text-[10px] text-rose-500">{h.returnQty} pkts loss/damage</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-500 block">Sales & Credits</span>
                <p className="font-bold text-slate-900 text-xs">Gross: ₹{h.grossSales.toLocaleString('en-IN')}</p>
                <p className="text-[11px] text-rose-600 font-medium">Credit: -₹{h.creditGiven}</p>
                <p className="text-[11px] text-emerald-600 font-medium">Recv: +₹{h.creditCollected}</p>
              </div>

              <div className="p-3 bg-slate-900 text-white rounded-xl">
                <span className="text-emerald-400 font-bold uppercase text-[10px] block">
                  Company Cash Handover
                </span>
                <p className="font-black text-white text-base mt-0.5">
                  ₹{h.netCash.toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          </div>
        )))}
      </div>
    </div>
  )
}
