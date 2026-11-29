import React, { useState, useEffect } from 'react'
import { useAuth } from '../../hooks/useAuth'
import {
  Store,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  Phone,
  MapPin,
  X
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

interface ShopItem {
  id: string
  name: string
  owner: string
  phone: string
  route: string
  balance: number
}

export const UserCreditPage: React.FC = () => {
  const { profile } = useAuth()
  const userRoute = profile?.assigned_route || ''

  const [shops, setShops] = useState<ShopItem[]>([])

  const fetchShops = async () => {
    try {
      let query = supabase.from('shops').select('*').eq('is_active', true)
      if (userRoute) {
        query = query.eq('route_area', userRoute)
      }
      const { data } = await query.order('name')

      if (data) {
        const mapped: ShopItem[] = data.map((sh: any) => ({
          id: sh.id,
          name: sh.name,
          owner: sh.owner_name || '',
          phone: sh.phone || '',
          route: sh.route_area,
          balance: Number(sh.current_balance || 0),
        }))
        setShops(mapped)
      }
    } catch (err) {
      console.error('Fetch shops error:', err)
    }
  }

  useEffect(() => {
    fetchShops()
  }, [userRoute])

  const [search, setSearch] = useState('')
  const [activeModal, setActiveModal] = useState<'give' | 'collect' | 'new_shop' | null>(null)
  const [selectedShop, setSelectedShop] = useState<ShopItem | null>(null)
  const [amount, setAmount] = useState('')
  const [notes, setNotes] = useState('')

  // New shop fields
  const [newShopName, setNewShopName] = useState('')
  const [newShopOwner, setNewShopOwner] = useState('')
  const [newShopPhone, setNewShopPhone] = useState('')

  const filteredShops = shops.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.owner.toLowerCase().includes(search.toLowerCase()) ||
      s.phone.includes(search)
  )

  const handleTransaction = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedShop || !amount || parseFloat(amount) <= 0) return

    const numAmount = parseFloat(amount)
    const newBal = activeModal === 'give' ? selectedShop.balance + numAmount : Math.max(0, selectedShop.balance - numAmount)

    // Optimistic UI update
    setShops(
      shops.map((s) => {
        if (s.id === selectedShop.id) {
          return { ...s, balance: newBal }
        }
        return s
      })
    )

    try {
      // 1. Log transaction in Supabase
      await supabase.from('credit_transactions').insert({
        shop_id: selectedShop.id,
        user_id: profile?.id,
        transaction_date: new Date().toISOString().split('T')[0],
        type: activeModal === 'give' ? 'given' : 'collected',
        amount: numAmount,
        notes: notes || null,
      })

      // 2. Update shop balance in Supabase
      await supabase.from('shops').update({ current_balance: newBal }).eq('id', selectedShop.id)
    } catch (err) {
      console.error('Error recording credit transaction:', err)
    }

    setActiveModal(null)
    setAmount('')
    setNotes('')
    setSelectedShop(null)
  }

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newShopName) return

    try {
      const { data, error } = await supabase
        .from('shops')
        .insert({
          name: newShopName,
          owner_name: newShopOwner || null,
          phone: newShopPhone || null,
          route_area: userRoute || 'General Area',
          current_balance: 0,
          credit_limit: 10000,
          created_by: profile?.id,
          is_active: true,
        })
        .select()
        .single()

      if (error) throw error

      if (data) {
        const created: ShopItem = {
          id: data.id,
          name: data.name,
          owner: data.owner_name || '',
          phone: data.phone || '',
          route: data.route_area,
          balance: 0,
        }
        setShops([created, ...shops])
      }
    } catch (err: any) {
      console.error('Error creating shop:', err)
      alert('Could not save new shop: ' + err.message)
    }

    setActiveModal(null)
    setNewShopName('')
    setNewShopOwner('')
    setNewShopPhone('')
  }

  const totalDuesInRoute = shops.reduce((sum, s) => sum + s.balance, 0)

  return (
    <div className="space-y-6">
      {/* Header & Route indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Route Shops & Credit Ledger</h1>
          <p className="text-sm text-slate-500">
            Shops along <strong>{userRoute}</strong>. Log credit given or collect outstanding dues.
          </p>
        </div>
        <button
          onClick={() => setActiveModal('new_shop')}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Add New Shop in Route
        </button>
      </div>

      {/* Route Dues Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">
              Total Outstanding in {userRoute}
            </p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">
              ₹ {totalDuesInRoute.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search shop name, owner, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Shops List */}
      {filteredShops.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-500">
          <p className="font-semibold text-slate-800 text-sm">No shops found for your route</p>
          <p className="text-xs text-slate-400 mt-1">Click "Add New Shop in Route" above to register retail stores.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredShops.map((shop) => (
          <div
            key={shop.id}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{shop.name}</h3>
                  <p className="text-xs text-slate-500 font-medium">{shop.owner}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    shop.balance > 0 ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {shop.balance > 0 ? 'Has Credit' : 'Clear'}
                </span>
              </div>

              <div className="mt-3 space-y-1 text-xs text-slate-500">
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {shop.phone}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {shop.route}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Pending Balance:</span>
                <span className="text-base font-extrabold text-slate-900">
                  ₹ {shop.balance.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-4 pt-2">
              <button
                onClick={() => {
                  setSelectedShop(shop)
                  setActiveModal('give')
                }}
                className="flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 transition"
              >
                <ArrowUpRight className="w-3.5 h-3.5 text-amber-600" />
                Give Credit
              </button>
              <button
                onClick={() => {
                  setSelectedShop(shop)
                  setActiveModal('collect')
                }}
                className="flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200 transition"
              >
                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                Collect Cash
              </button>
            </div>
          </div>
        ))}
      </div>
    )}

      {/* Modal: Give Credit or Collect Payment */}
      {(activeModal === 'give' || activeModal === 'collect') && selectedShop && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {activeModal === 'give' ? 'Log Credit Sale' : 'Collect Credit Payment'}
              </h3>
              <button
                onClick={() => setActiveModal(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 mt-2">
              Shop: <strong className="text-slate-800">{selectedShop.name}</strong> • Current Balance: ₹{selectedShop.balance}
            </p>

            <form onSubmit={handleTransaction} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="e.g. 1500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes / Bill Details (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bread 20pkts + Buns 10pkts"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2.5 px-4 rounded-xl text-white text-xs font-semibold shadow-md ${
                    activeModal === 'give'
                      ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
                      : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                  }`}
                >
                  Confirm {activeModal === 'give' ? 'Credit' : 'Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add New Shop */}
      {activeModal === 'new_shop' && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Register New Shop in Route</h3>
              <button
                onClick={() => setActiveModal(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateShop} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shop Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Royal Bakery"
                  value={newShopName}
                  onChange={(e) => setNewShopName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Owner / Contact Person
                </label>
                <input
                  type="text"
                  placeholder="e.g. Shameer Khan"
                  value={newShopOwner}
                  onChange={(e) => setNewShopOwner(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={newShopPhone}
                  onChange={(e) => setNewShopPhone(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Route (Auto-Assigned)
                </label>
                <input
                  type="text"
                  disabled
                  value={userRoute}
                  className="w-full px-3.5 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-600 text-xs font-medium"
                />
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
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

