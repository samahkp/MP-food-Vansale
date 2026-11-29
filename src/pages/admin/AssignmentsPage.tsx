import React, { useState, useEffect } from 'react'
import {
  Plus,
  Trash2,
  Package,
  Truck,
  MapPin,
  Calendar,
  CheckCircle2,
  User,
  Loader2,
  AlertCircle
} from 'lucide-react'
import { Select } from '../../components/common/Select'
import { supabase } from '../../lib/supabase'
import type { Product, UserProfile } from '../../types'

interface DispatchItem {
  productId: string
  productName: string
  availableStock: number
  unitPrice: number
  allocatedQty: number
}

export const AdminAssignmentsPage: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  const [selectedUserId, setSelectedUserId] = useState('')
  const [dispatchDate, setDispatchDate] = useState(new Date().toISOString().split('T')[0])
  const [dispatchItems, setDispatchItems] = useState<DispatchItem[]>([])
  const [selectedProductToAdd, setSelectedProductToAdd] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Fetch real users and products from Supabase
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [usersRes, prodsRes] = await Promise.all([
          supabase.from('profiles').select('*').eq('role', 'user').eq('is_active', true),
          supabase.from('products').select('*').eq('is_active', true)
        ])

        if (usersRes.data && usersRes.data.length > 0) {
          setUsers(usersRes.data as UserProfile[])
          setSelectedUserId(usersRes.data[0].id)
        }
        if (prodsRes.data && prodsRes.data.length > 0) {
          setProducts(prodsRes.data as Product[])
        }
      } catch (err: any) {
        console.error('Error fetching data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const selectedUser = users.find((u) => u.id === selectedUserId)

  const handleQtyChange = (productId: string, qty: number) => {
    setDispatchItems(
      dispatchItems.map((item) =>
        item.productId === productId
          ? { ...item, allocatedQty: Math.max(0, isNaN(qty) ? 0 : qty) }
          : item
      )
    )
  }

  const handleAddProduct = () => {
    if (!selectedProductToAdd) return
    const prod = products.find((p) => p.id === selectedProductToAdd)
    if (!prod) return
    if (dispatchItems.some((item) => item.productId === prod.id)) return

    setDispatchItems([
      ...dispatchItems,
      {
        productId: prod.id,
        productName: prod.name,
        availableStock: prod.current_stock,
        unitPrice: prod.unit_price,
        allocatedQty: 10,
      },
    ])
    setSelectedProductToAdd('')
  }

  const handleRemoveItem = (productId: string) => {
    setDispatchItems(dispatchItems.filter((i) => i.productId !== productId))
  }

  const totalQty = dispatchItems.reduce((sum, item) => sum + item.allocatedQty, 0)
  const totalValue = dispatchItems.reduce(
    (sum, item) => sum + item.allocatedQty * item.unitPrice,
    0
  )

  const handleSubmitDispatch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUserId || dispatchItems.length === 0) return

    setSubmitting(true)
    setErrorMsg(null)

    try {
      // Create assignment record in Supabase
      const { data: assignmentData, error: assignErr } = await supabase
        .from('assignments')
        .insert({
          user_id: selectedUserId,
          assignment_date: dispatchDate,
          vehicle_no: selectedUser?.vehicle_no,
          route_area: selectedUser?.assigned_route,
          status: 'assigned',
        })
        .select()
        .single()

      if (assignErr) throw assignErr

      // Create item lines
      if (assignmentData) {
        const itemPayloads = dispatchItems.map((item) => ({
          assignment_id: assignmentData.id,
          product_id: item.productId,
          allocated_qty: item.allocatedQty,
          unit_price: item.unitPrice,
        }))

        const { error: itemsErr } = await supabase
          .from('assignment_items')
          .insert(itemPayloads)

        if (itemsErr) throw itemsErr
      }

      setSubmitted(true)
      setDispatchItems([])
      setTimeout(() => setSubmitted(false), 4000)
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to dispatch stock.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-500 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Loading sales team & product inventory...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Daily Stock Allocation & Dispatch</h1>
        <p className="text-sm text-slate-500">
          Assign products and stock quantities to sales representatives and vehicles for today's market run.
        </p>
      </div>

      {submitted && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
          <div>
            <p className="font-bold">Stock successfully assigned & dispatched!</p>
            <p className="text-xs text-emerald-700">
              {totalQty} items allocated to {selectedUser?.full_name} for vehicle {selectedUser?.vehicle_no}.
            </p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-800">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <p className="text-xs font-semibold">{errorMsg}</p>
        </div>
      )}

      {/* Dispatch Config Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Truck className="w-5 h-5 text-emerald-600" />
          1. Select Sales Representative & Route
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Select
              label="Sales Representative"
              icon={User}
              variant="emerald"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              options={users.map((u) => ({
                value: u.id,
                label: `${u.full_name} — ${u.assigned_route || 'No Route'} (${u.vehicle_no || 'No Vehicle'})`,
              }))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dispatch Date
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="date"
                value={dispatchDate}
                onChange={(e) => setDispatchDate(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Selected User Route / Vehicle Details Preview */}
        {selectedUser && (
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-emerald-900 font-semibold">
              <MapPin className="w-4 h-4 text-emerald-600" />
              Target Route: <strong className="text-slate-900">{selectedUser.assigned_route || 'Not assigned'}</strong>
            </span>
            <span className="text-emerald-300">•</span>
            <span className="flex items-center gap-1.5 text-emerald-900 font-semibold">
              <Truck className="w-4 h-4 text-blue-600" />
              Assigned Vehicle: <strong className="text-slate-900">{selectedUser.vehicle_no || 'Not assigned'}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Dispatch Items Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">2. Dispatched Products & Quantities</h2>
            <p className="text-xs text-slate-500">Add food items to be loaded onto the vehicle</p>
          </div>

          {/* Add product dropdown inline */}
          <div className="flex items-center gap-2">
            <div className="w-[240px]">
              <Select
                inputSize="sm"
                placeholder="Select product to add..."
                value={selectedProductToAdd}
                onChange={(e) => setSelectedProductToAdd(e.target.value)}
                options={products
                  .filter((p) => !dispatchItems.some((item) => item.productId === p.id))
                  .map((p) => ({
                    value: p.id,
                    label: `${p.name} (Stock: ${p.current_stock})`,
                  }))}
              />
            </div>
            <button
              onClick={handleAddProduct}
              disabled={!selectedProductToAdd}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Product Name</th>
                <th className="px-6 py-3 text-right">Unit Price</th>
                <th className="px-6 py-3 text-center">Warehouse Stock</th>
                <th className="px-6 py-3 text-center">Assign Quantity</th>
                <th className="px-6 py-3 text-right">Total Value</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {dispatchItems.map((item) => (
                <tr key={item.productId} className="hover:bg-slate-50/70 transition">
                  <td className="px-6 py-3.5 font-semibold text-slate-900 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                      <Package className="w-4 h-4" />
                    </div>
                    {item.productName}
                  </td>
                  <td className="px-6 py-3.5 text-right font-medium">₹{item.unitPrice}</td>
                  <td className="px-6 py-3.5 text-center text-xs text-slate-500">
                    {item.availableStock} in stock
                  </td>
                  <td className="px-6 py-3.5 text-center">
                    <input
                      type="number"
                      min="0"
                      max={item.availableStock}
                      value={item.allocatedQty === 0 ? '' : item.allocatedQty}
                      placeholder="0"
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.trim()
                        const parsed = raw === '' ? 0 : parseInt(raw, 10)
                        handleQtyChange(item.productId, isNaN(parsed) ? 0 : parsed)
                      }}
                      className="w-24 px-3 py-1.5 text-center font-bold bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-950 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder:text-slate-400"
                    />
                  </td>
                  <td className="px-6 py-3.5 text-right font-bold text-slate-900">
                    ₹{(item.allocatedQty * item.unitPrice).toLocaleString('en-IN')}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => handleRemoveItem(item.productId)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
              <tr>
                <td colSpan={3} className="px-6 py-3.5 text-right">
                  Total Dispatched Load:
                </td>
                <td className="px-6 py-3.5 text-center text-emerald-700 font-extrabold text-base">
                  {totalQty} pkts
                </td>
                <td className="px-6 py-3.5 text-right text-emerald-700 font-black text-base">
                  ₹{totalValue.toLocaleString('en-IN')}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Submit Dispatch */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Stock will be deducted from central warehouse and assigned to the driver's active daily sheet.
          </p>
          <button
            onClick={handleSubmitDispatch}
            disabled={submitting}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition flex items-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Dispatching Stock...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Confirm Stock Dispatch
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
