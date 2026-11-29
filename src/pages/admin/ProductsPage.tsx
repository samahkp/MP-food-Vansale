import React, { useState, useEffect } from 'react'
import {
  Package,
  Plus,
  Search,
  Edit2,
  X,
  Coins,
  Layers,
  RefreshCw
} from 'lucide-react'
import { Select } from '../../components/common/Select'
import { supabase } from '../../lib/supabase'
import type { Product } from '../../types'

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch real products from Supabase
  const fetchProducts = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.warn('Error fetching products from Supabase:', error.message)
        setProducts([])
      } else if (data) {
        setProducts(data as Product[])
      }
    } catch (err) {
      console.error('Fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  // Form states
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [category, setCategory] = useState('Breads')
  const [unitPrice, setUnitPrice] = useState('')
  const [costPrice, setCostPrice] = useState('')
  const [commissionPerUnit, setCommissionPerUnit] = useState('')
  const [stock, setStock] = useState('')
  const [unitType, setUnitType] = useState('packet')

  const categories = ['All', 'Breads', 'Buns', 'Rusk & Cookies', 'Cakes', 'Snacks']

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()))
    const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  const openAddModal = () => {
    setEditingProduct(null)
    setName('')
    setSku('')
    setCategory('Breads')
    setUnitPrice('')
    setCostPrice('')
    setCommissionPerUnit('2.00')
    setStock('')
    setUnitType('packet')
    setIsModalOpen(true)
  }

  const openEditModal = (p: Product) => {
    setEditingProduct(p)
    setName(p.name)
    setSku(p.sku || '')
    setCategory(p.category)
    setUnitPrice(p.unit_price.toString())
    setCostPrice(p.cost_price.toString())
    setCommissionPerUnit(p.commission_per_unit.toString())
    setStock(p.current_stock.toString())
    setUnitType(p.unit_type)
    setIsModalOpen(true)
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !unitPrice) return

    const productPayload = {
      name,
      sku: sku || `SKU-${Date.now().toString().slice(-4)}`,
      category,
      unit_price: parseFloat(unitPrice),
      cost_price: parseFloat(costPrice) || 0,
      commission_per_unit: parseFloat(commissionPerUnit) || 0,
      current_stock: parseInt(stock) || 0,
      unit_type: unitType,
      is_active: true,
    }

    if (editingProduct) {
      // Update in Supabase
      const { error } = await supabase
        .from('products')
        .update(productPayload)
        .eq('id', editingProduct.id)

      if (error) {
        console.warn('Error updating product in Supabase:', error.message)
      }
      // Optimistic update in state
      setProducts(
        products.map((p) =>
          p.id === editingProduct.id ? { ...p, ...productPayload } : p
        )
      )
    } else {
      // Insert into Supabase
      const { data, error } = await supabase
        .from('products')
        .insert(productPayload)
        .select()
        .single()

      if (error) {
        console.warn('Error inserting product into Supabase:', error.message)
        // Fallback local ID
        setProducts([{ id: Date.now().toString(), ...productPayload }, ...products])
      } else if (data) {
        setProducts([data as Product, ...products])
      }
    }

    setIsModalOpen(false)
  }

  const toggleProductActive = async (id: string) => {
    const target = products.find((p) => p.id === id)
    if (!target) return
    const newStatus = !target.is_active

    // Update in Supabase
    await supabase.from('products').update({ is_active: newStatus }).eq('id', id)

    // Update state
    setProducts(
      products.map((p) => (p.id === id ? { ...p, is_active: newStatus } : p))
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Products & Commissions</h1>
          <p className="text-sm text-slate-500">
            Manage food products, central warehouse inventory levels, and salesperson commission rates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchProducts}
            title="Refresh from Supabase"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Add New Product
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                categoryFilter === cat
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search products, SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Product Name</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3 text-right">Selling Price</th>
                <th className="px-6 py-3 text-right">Cost Price</th>
                <th className="px-6 py-3 text-right">Sales Commission</th>
                <th className="px-6 py-3 text-center">Warehouse Stock</th>
                <th className="px-6 py-3 text-center">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400 text-xs">
                    No products found in database. Click "Add New Product" to create your product catalog.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                const isLowStock = p.current_stock < 50
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                          <Package className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{p.name}</p>
                          <p className="text-xs text-slate-400 font-mono">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium text-slate-600">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {p.category}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right font-bold text-slate-900">
                      ₹{p.unit_price} <span className="text-xs text-slate-400 font-normal">/{p.unit_type}</span>
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs font-medium text-slate-500">
                      ₹{p.cost_price}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <Coins className="w-3.5 h-3.5 text-emerald-600" />
                        ₹{p.commission_per_unit} <span className="text-[10px] text-slate-400">/{p.unit_type}</span>
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          isLowStock
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {p.current_stock} {p.unit_type}s
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <button
                        onClick={() => toggleProductActive(p.id)}
                        className={`text-xs font-bold px-2 py-0.5 rounded-md transition ${
                          p.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {p.is_active ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        onClick={() => openEditModal(p)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                )
              }))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingProduct ? 'Edit Product' : 'Add New Food Product'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Whole Wheat Bread 400g"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    SKU / Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BRD-002"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>
                <Select
                  label="Category"
                  icon={Layers}
                  variant="emerald"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  options={[
                    { value: 'Breads', label: 'Breads' },
                    { value: 'Buns', label: 'Buns' },
                    { value: 'Rusk & Cookies', label: 'Rusk & Cookies' },
                    { value: 'Cakes', label: 'Cakes' },
                    { value: 'Snacks', label: 'Snacks' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    placeholder="40"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cost Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="28"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    placeholder="100"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Sales Commission Config Field */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl">
                <label className="block text-xs font-bold text-emerald-900 mb-1 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-emerald-600" />
                  Sales Rep Commission per Unit (₹)
                </label>
                <input
                  type="number"
                  step="0.25"
                  required
                  placeholder="2.00"
                  value={commissionPerUnit}
                  onChange={(e) => setCommissionPerUnit(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-emerald-300 rounded-xl text-xs font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[11px] text-emerald-700 mt-1">
                  Cash earned by the salesperson for each unit of this product sold.
                </p>
              </div>

              <Select
                label="Unit Type"
                variant="emerald"
                value={unitType}
                onChange={(e) => setUnitType(e.target.value)}
                options={[
                  { value: 'packet', label: 'packet' },
                  { value: 'box', label: 'box' },
                  { value: 'piece', label: 'piece' },
                  { value: 'kg', label: 'kg' },
                ]}
              />

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 px-4 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-md shadow-emerald-600/20"
                >
                  {editingProduct ? 'Update Product' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
