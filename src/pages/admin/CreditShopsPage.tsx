import React, { useState, useEffect } from 'react'
import {
  Store,
  Plus,
  Search,
  MapPin,
  ArrowUpRight,
  ArrowDownLeft,
  X,
  RefreshCw
} from 'lucide-react'
import { Select } from '../../components/common/Select'
import { supabase } from '../../lib/supabase'
import type { Shop } from '../../types'

export const AdminCreditShopsPage: React.FC = () => {
  const routes = ['All Routes', 'North Market Route', 'East Highway Area', 'Town Center & Junction']

  const [shops, setShops] = useState<Shop[]>([])
  const [loading, setLoading] = useState(true)

  const fetchShops = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('shops')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.warn('Error fetching shops:', error.message)
      } else if (data) {
        setShops(data as Shop[])
      }
    } catch (err: any) {
      console.error('Fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchShops()
  }, [])

  const [search, setSearch] = useState('')
  const [selectedRoute, setSelectedRoute] = useState('All Routes')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [historyShop, setHistoryShop] = useState<Shop | null>(null)
  const [historyTransactions, setHistoryTransactions] = useState<any[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  useEffect(() => {
    if (!historyShop) {
      setHistoryTransactions([])
      return
    }
    const fetchHistory = async () => {
      setLoadingHistory(true)
      try {
        const { data, error } = await supabase
          .from('credit_transactions')
          .select('*, user:profiles(full_name)')
          .eq('shop_id', historyShop.id)
          .order('created_at', { ascending: false })
        if (error) throw error
        if (data) {
          setHistoryTransactions(data)
        }
      } catch (err: any) {
        console.error('Error fetching transactions:', err)
      } finally {
        setLoadingHistory(false)
      }
    }
    fetchHistory()
  }, [historyShop])

  // Form states
  const [name, setName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [routeArea, setRouteArea] = useState('North Market Route')
  const [creditLimit, setCreditLimit] = useState('10000')

  const filteredShops = shops.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.owner_name && s.owner_name.toLowerCase().includes(search.toLowerCase())) ||
      (s.phone && s.phone.includes(search))
    const matchesRoute = selectedRoute === 'All Routes' || s.route_area === selectedRoute
    return matchesSearch && matchesRoute
  })

  const totalMarketCredit = filteredShops.reduce((sum, s) => sum + s.current_balance, 0)

  const handleAddShop = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name) return

    const payload = {
      name,
      owner_name: ownerName,
      phone,
      address,
      route_area: routeArea,
      current_balance: 0,
      credit_limit: parseFloat(creditLimit) || 10000,
      is_active: true,
    }

    const { data, error } = await supabase.from('shops').insert(payload).select().single()

    if (error) {
      console.warn('Error inserting shop:', error.message)
      alert('Could not save shop: ' + error.message)
    } else if (data) {
      setShops([data as Shop, ...shops])
      setIsAddModalOpen(false)
      setName('')
      setOwnerName('')
      setPhone('')
      setAddress('')
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-500 gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Loading credit ledger & shop accounts...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Credit Shops & Market Dues Ledger</h1>
          <p className="text-sm text-slate-500">
            Monitor retailer khata / credit accounts, outstanding balances, and repayment history across routes.
          </p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Register New Shop
        </button>
      </div>

      {/* KPI & Route Filter Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase">
              Total Outstanding Market Dues
            </span>
            <p className="text-2xl font-black text-slate-900 mt-0.5">
              ₹ {totalMarketCredit.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200">
            {routes.map((r) => (
              <button
                key={r}
                onClick={() => setSelectedRoute(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  selectedRoute === r
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search shop, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Shops Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Shop Name & Owner</th>
                <th className="px-6 py-3">Route / Area</th>
                <th className="px-6 py-3">Phone</th>
                <th className="px-6 py-3 text-right">Credit Limit</th>
                <th className="px-6 py-3 text-right">Outstanding Dues</th>
                <th className="px-6 py-3 text-center">Status</th>
                <th className="px-6 py-3 text-right">Ledger History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredShops.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400 text-xs">
                    No shops registered yet. Click "Register New Shop" above to add retailer accounts.
                  </td>
                </tr>
              ) : (
                filteredShops.map((shop) => {
                const isOverLimit = shop.current_balance >= shop.credit_limit
                return (
                  <tr key={shop.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs">
                          <Store className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{shop.name}</p>
                          <p className="text-xs text-slate-500">{shop.owner_name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1 text-slate-700">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        {shop.route_area}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500 font-mono">
                      {shop.phone || '—'}
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs font-medium text-slate-500">
                      ₹{shop.credit_limit.toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <span
                        className={`text-base font-extrabold ${
                          isOverLimit
                            ? 'text-rose-600'
                            : shop.current_balance > 0
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        ₹ {shop.current_balance.toLocaleString('en-IN')}
                      </span>
                      {isOverLimit && (
                        <span className="block text-[10px] text-rose-500 font-semibold">
                          ⚠️ Over limit!
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                          shop.current_balance === 0
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {shop.current_balance === 0 ? 'Clear' : 'Pending Dues'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        onClick={() => setHistoryShop(shop)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-100 hover:text-emerald-900 text-slate-700 text-xs font-semibold transition"
                      >
                        View Audit
                      </button>
                    </td>
                  </tr>
                )
              }))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit History Drawer / Modal */}
      {historyShop && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">{historyShop.name} — Khata History</h3>
                <p className="text-xs text-slate-500">{historyShop.route_area} • Owner: {historyShop.owner_name}</p>
              </div>
              <button
                onClick={() => setHistoryShop(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-4 p-3 bg-slate-50 rounded-xl flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Current Outstanding Balance:</span>
              <span className="text-lg font-black text-amber-700">
                ₹ {historyShop.current_balance.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto">
              {loadingHistory ? (
                <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
                  Loading credit history...
                </div>
              ) : historyTransactions.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No credit transactions recorded for this shop yet.
                </div>
              ) : (
                historyTransactions.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl border border-slate-100 bg-white flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`p-1.5 rounded-lg ${
                          t.type === 'given' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {t.type === 'given' ? (
                          <ArrowUpRight className="w-4 h-4" />
                        ) : (
                          <ArrowDownLeft className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">
                          {t.type === 'given' ? 'Credit Given (Goods Delivered)' : 'Payment Collected (Cash Recv)'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {t.transaction_date || (t.created_at ? new Date(t.created_at).toLocaleDateString('en-IN') : 'Date')} • Rep: {t.user?.full_name || 'Driver'} {t.notes ? `• ${t.notes}` : ''}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-bold text-sm ${
                        t.type === 'given' ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {t.type === 'given' ? '+' : '-'} ₹{Number(t.amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setHistoryShop(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Shop Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Register New Retail Shop</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddShop} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shop Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Royal Bakery"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Owner Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Shameer Khan"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <Select
                label="Route / Area"
                icon={MapPin}
                required
                variant="emerald"
                value={routeArea}
                onChange={(e) => setRouteArea(e.target.value)}
                options={[
                  { value: 'North Market Route', label: 'North Market Route' },
                  { value: 'East Highway Area', label: 'East Highway Area' },
                  { value: 'Town Center & Junction', label: 'Town Center & Junction' },
                ]}
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Credit Limit (₹)
                </label>
                <input
                  type="number"
                  placeholder="10000"
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 py-2 px-4 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-md shadow-emerald-600/20"
                >
                  Save Shop
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
