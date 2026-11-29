import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import {
  Package,
  Store,
  CheckCircle2,
  MapPin,
  Truck,
  ArrowRight,
  Sparkles,
  Coins,
  RefreshCw
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

export const UserDashboardPage: React.FC = () => {
  const { profile } = useAuth()
  const [assignedProducts, setAssignedProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchMyStock = async () => {
      if (!profile?.id) return
      try {
        setLoading(true)
        const today = new Date().toISOString().split('T')[0]
        const { data } = await supabase
          .from('assignments')
          .select('*, items:assignment_items(*, product:products(*))')
          .eq('user_id', profile.id)
          .eq('assignment_date', today)
          .order('created_at', { ascending: false })
          .limit(1)

        if (data && data.length > 0 && data[0].items) {
          const mapped = data[0].items.map((i: any) => ({
            id: i.id,
            name: i.product?.name || 'Item',
            sku: i.product?.sku || '',
            allocatedQty: i.allocated_qty,
            unitPrice: i.unit_price,
            commissionPerUnit: i.product?.commission_per_unit || 0,
          }))
          setAssignedProducts(mapped)
        } else {
          setAssignedProducts([])
        }
      } catch (err) {
        console.error('Error fetching driver load:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchMyStock()
  }, [profile?.id])

  const totalPackets = assignedProducts.reduce((sum, p) => sum + p.allocatedQty, 0)
  const totalStockValue = assignedProducts.reduce((sum, p) => sum + p.allocatedQty * p.unitPrice, 0)
  const totalPotentialCommission = assignedProducts.reduce(
    (sum, p) => sum + p.allocatedQty * p.commissionPerUnit,
    0
  )

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-500 gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Loading your vehicle stock...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Route & Vehicle Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 rounded-2xl p-6 text-white shadow-lg shadow-emerald-700/20">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2 bg-slate-900 rounded-2xl border border-slate-800 shadow-md flex-shrink-0">
              <img src="/logo.png" alt="MP FOODS" className="h-11 w-auto object-contain drop-shadow" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-semibold backdrop-blur-xs">
                  <Sparkles className="w-3 h-3 text-emerald-200" /> Active Run
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold">{profile?.full_name || 'Driver / Sales Rep'}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-emerald-100">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-200" />
                  Route: <strong className="text-white">{profile?.assigned_route || 'North Route'}</strong>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-emerald-200" />
                  Vehicle: <strong className="text-white">{profile?.vehicle_no || 'KL-07-AB-1234'}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-3">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 sm:p-4 border border-white/20 text-left sm:text-right">
              <p className="text-[11px] sm:text-xs text-emerald-100 uppercase font-bold tracking-wider">Total Load</p>
              <p className="text-2xl sm:text-3xl font-black mt-0.5">{totalPackets} <span className="text-sm font-normal">pkts</span></p>
              <p className="text-[11px] sm:text-xs text-emerald-100 font-medium">₹{totalStockValue.toLocaleString('en-IN')}</p>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 sm:p-4 border border-emerald-300/30 text-left sm:text-right">
              <p className="text-[11px] sm:text-xs text-emerald-200 uppercase font-bold tracking-wider flex items-center sm:justify-end gap-1">
                <Coins className="w-3.5 h-3.5" /> Max Commission
              </p>
              <p className="text-2xl sm:text-3xl font-black mt-0.5 text-white">₹{totalPotentialCommission}</p>
              <p className="text-[10px] sm:text-[11px] text-emerald-100 font-medium">If all items sold</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Navigation Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          to="/user/credit"
          className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 shadow-xs hover:shadow-md transition flex items-center justify-between group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 group-hover:text-emerald-600 transition">
                Route Shops & Credit Ledger
              </h3>
              <p className="text-xs text-slate-500">
                Log credit given to shops or collect pending payments
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition" />
        </Link>

        <Link
          to="/user/daily-entry"
          className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 shadow-xs hover:shadow-md transition flex items-center justify-between group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 group-hover:text-emerald-600 transition">
                End-of-Day Checkout Form
              </h3>
              <p className="text-xs text-slate-500">
                Submit sold quantities, view your earned cash & reconcile
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition" />
        </Link>
      </div>

      {/* Dispatched Product Load Table with Commissions */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Your Assigned Stock for Today</h2>
            <p className="text-xs text-slate-500">
              Loaded products, unit prices, and your commission earned per unit sold
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Active Load
          </span>
        </div>

        {/* Mobile View: Touch-Friendly Product Cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {assignedProducts.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              No stock allocated to your vehicle yet today. Once an administrator assigns your daily run, it will appear here.
            </div>
          ) : (
            assignedProducts.map((p) => (
            <div key={p.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm leading-tight">{p.name}</h3>
                    <p className="text-[11px] text-slate-400 font-mono">{p.sku}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold text-xs flex-shrink-0">
                  {p.allocatedQty} pkts
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                <div className="bg-slate-50 p-2 rounded-xl">
                  <span className="text-[10px] text-slate-500 block font-medium">Selling Price</span>
                  <span className="font-bold text-slate-800">₹{p.unitPrice}</span>
                </div>
                <div className="bg-emerald-50/70 border border-emerald-200/60 p-2 rounded-xl">
                  <span className="text-[10px] text-emerald-700 block font-medium">Commission</span>
                  <span className="font-bold text-emerald-800">+₹{p.commissionPerUnit.toFixed(1)}/pkt</span>
                </div>
                <div className="bg-emerald-50 border border-emerald-200/60 p-2 rounded-xl">
                  <span className="text-[10px] text-emerald-700 block font-semibold">Max Earn</span>
                  <span className="font-black text-emerald-800">
                    ₹{(p.allocatedQty * p.commissionPerUnit).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                <span>Stock Value:</span>
                <span className="font-bold text-slate-800">₹{(p.allocatedQty * p.unitPrice).toLocaleString('en-IN')}</span>
              </div>
            </div>
          )))}

          {/* Mobile Footer Total */}
          <div className="p-4 bg-slate-50/90 border-t border-slate-200 flex items-center justify-between text-xs">
            <div>
              <p className="font-bold text-slate-900 text-sm">{totalPackets} pkts Total</p>
              <p className="text-slate-500">Value: ₹{totalStockValue.toLocaleString('en-IN')}</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-emerald-700 block">Total Max Earn</span>
              <span className="text-base font-black text-emerald-700">₹{totalPotentialCommission.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Desktop View: Full Table (hidden on mobile phones) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Product Name</th>
                <th className="px-6 py-3">SKU</th>
                <th className="px-6 py-3 text-right">Selling Price</th>
                <th className="px-6 py-3 text-right">Commission Rate</th>
                <th className="px-6 py-3 text-center">Assigned Qty</th>
                <th className="px-6 py-3 text-right text-emerald-700">Max Earnable Cash</th>
                <th className="px-6 py-3 text-right">Stock Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {assignedProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400 text-xs">
                    No products assigned to your vehicle yet today.
                  </td>
                </tr>
              ) : (
                assignedProducts.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-6 py-3.5 font-semibold text-slate-900 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                      <Package className="w-4 h-4" />
                    </div>
                    {p.name}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500 font-mono">{p.sku}</td>
                  <td className="px-6 py-3.5 text-right font-medium">₹{p.unitPrice}</td>
                  <td className="px-6 py-3.5 text-right font-bold text-emerald-700 text-xs">
                    + ₹{p.commissionPerUnit.toFixed(2)}/pkt
                  </td>
                  <td className="px-6 py-3.5 text-center font-bold text-slate-900">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-900">
                      {p.allocatedQty} pkts
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right font-extrabold text-emerald-700">
                    ₹{(p.allocatedQty * p.commissionPerUnit).toLocaleString('en-IN')}
                  </td>
                  <td className="px-6 py-3.5 text-right font-bold text-slate-900">
                    ₹{(p.allocatedQty * p.unitPrice).toLocaleString('en-IN')}
                  </td>
                </tr>
              )))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
              <tr>
                <td colSpan={4} className="px-6 py-3 text-right">
                  Total Dispatched Load:
                </td>
                <td className="px-6 py-3 text-center">{totalPackets} pkts</td>
                <td className="px-6 py-3 text-right text-emerald-700 font-black text-base">
                  ₹{totalPotentialCommission.toLocaleString('en-IN')}
                </td>
                <td className="px-6 py-3 text-right text-slate-900 font-black text-base">
                  ₹{totalStockValue.toLocaleString('en-IN')}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}
