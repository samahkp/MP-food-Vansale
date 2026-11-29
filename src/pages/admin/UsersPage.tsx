import React, { useState, useEffect } from 'react'
import {
  Plus,
  Truck,
  MapPin,
  Mail,
  Phone,
  Edit2,
  X,
  Search,
  Wallet,
  ShieldCheck,
  Lock,
  RefreshCw,
  AlertCircle,
  CheckCircle2
} from 'lucide-react'
import { Select } from '../../components/common/Select'
import { supabase } from '../../lib/supabase'
import type { UserProfile } from '../../types'

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null)

  // Form inputs
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<'user' | 'super_admin'>('user')
  const [assignedRoute, setAssignedRoute] = useState('')
  const [vehicleNo, setVehicleNo] = useState('')
  const [vehicleType, setVehicleType] = useState('Van (Eeco)')
  const [baseSalary, setBaseSalary] = useState('12000')

  const [formError, setFormError] = useState<string | null>(null)
  const [formLoading, setFormLoading] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  // Fetch real users from Supabase
  const fetchUsers = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.warn('Error fetching profiles from Supabase:', error.message)
        setUsers([])
      } else if (data) {
        setUsers(data as UserProfile[])
      }
    } catch (err) {
      console.error('Fetch users error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const filteredUsers = users.filter(
    (u) =>
      u.full_name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.assigned_route && u.assigned_route.toLowerCase().includes(search.toLowerCase())) ||
      (u.vehicle_no && u.vehicle_no.toLowerCase().includes(search.toLowerCase()))
  )

  const openAddModal = () => {
    setEditingUser(null)
    setFullName('')
    setEmail('')
    setPassword('')
    setPhone('')
    setRole('user')
    setAssignedRoute('')
    setVehicleNo('')
    setVehicleType('Van (Eeco)')
    setBaseSalary('12000')
    setFormError(null)
    setIsModalOpen(true)
  }

  const openEditModal = (u: UserProfile) => {
    setEditingUser(u)
    setFullName(u.full_name)
    setEmail(u.email)
    setPassword('')
    setPhone(u.phone || '')
    setRole(u.role)
    setAssignedRoute(u.assigned_route || '')
    setVehicleNo(u.vehicle_no || '')
    setVehicleType(u.vehicle_type || 'Van (Eeco)')
    setBaseSalary(u.base_salary?.toString() || '0')
    setFormError(null)
    setIsModalOpen(true)
  }

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fullName || !email) return
    setFormError(null)

    if (!editingUser && (!password || password.length < 6)) {
      setFormError('Please provide a password of at least 6 characters.')
      return
    }

    setFormLoading(true)

    try {
      if (editingUser) {
        // Update existing profile in Supabase
        const payload = {
          full_name: fullName,
          email,
          phone,
          role,
          assigned_route: assignedRoute,
          vehicle_no: vehicleNo,
          vehicle_type: vehicleType,
          base_salary: parseFloat(baseSalary) || 0,
        }

        const { error } = await supabase
          .from('profiles')
          .update(payload)
          .eq('id', editingUser.id)

        if (error) {
          console.warn('Update profile error:', error.message)
        }

        setUsers(
          users.map((u) => (u.id === editingUser.id ? { ...u, ...payload } : u))
        )
        setToastMsg(`Updated profile for ${fullName}`)
        setTimeout(() => setToastMsg(null), 3000)
        setIsModalOpen(false)
      } else {
        // Create new user in Supabase Auth
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              role,
            },
          },
        })

        if (authErr) {
          setFormError(authErr.message)
          setFormLoading(false)
          return
        }

        const userId = authData?.user?.id || Date.now().toString()

        // Update/insert extended profile fields
        const profilePayload: UserProfile = {
          id: userId,
          full_name: fullName,
          email,
          phone,
          role,
          assigned_route: assignedRoute,
          vehicle_no: vehicleNo,
          vehicle_type: vehicleType,
          base_salary: parseFloat(baseSalary) || 0,
          is_active: true,
        }

        const { error: profErr } = await supabase
          .from('profiles')
          .upsert(profilePayload)

        if (profErr) {
          console.warn('Profile upsert warning:', profErr.message)
        }

        setUsers([profilePayload, ...users])
        setToastMsg(`User ${fullName} created successfully! They can log in with password now.`)
        setTimeout(() => setToastMsg(null), 4000)
        setIsModalOpen(false)
      }
    } catch (err: any) {
      setFormError(err.message || 'An unexpected error occurred.')
    } finally {
      setFormLoading(false)
    }
  }

  const toggleUserActive = async (id: string) => {
    const target = users.find((u) => u.id === id)
    if (!target) return
    const newStatus = !target.is_active

    await supabase.from('profiles').update({ is_active: newStatus }).eq('id', id)

    setUsers(
      users.map((u) => (u.id === id ? { ...u, is_active: newStatus } : u))
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff, Routes & Salaries</h1>
          <p className="text-sm text-slate-500">
            Create sales users, assign them dedicated market routes, vehicle registration, and base salaries.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchUsers}
            title="Refresh Users from Supabase"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Create New User
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, route, vehicle number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Showing <strong>{filteredUsers.length}</strong> staff members
        </div>
      </div>

      {/* Users Cards / Table */}
      {filteredUsers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-500">
          <p className="font-semibold text-slate-800 text-sm">No team members registered yet</p>
          <p className="text-xs text-slate-400 mt-1">Click "Add Team Member" above to create sales representative accounts.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsers.map((u) => (
          <div
            key={u.id}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center text-sm border border-emerald-200">
                    {u.full_name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{u.full_name}</h3>
                    <span
                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${
                        u.role === 'super_admin'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {u.role === 'super_admin' ? 'Super Admin' : 'Sales Representative'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => openEditModal(u)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span className="truncate">{u.email}</span>
                </p>
                {u.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{u.phone}</span>
                  </p>
                )}
                <p className="flex items-center gap-2">
                  <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-slate-500">Base Salary:</span>
                  <strong className="text-slate-900">₹{u.base_salary?.toLocaleString('en-IN') || 0} / mo</strong>
                </p>
              </div>

              {/* Route & Vehicle Box */}
              {u.role === 'user' && (
                <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                  <div className="flex items-center gap-2 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span className="text-slate-500">Route:</span>
                    <strong className="text-slate-900 font-semibold truncate">
                      {u.assigned_route || 'Not assigned'}
                    </strong>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <Truck className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                    <span className="text-slate-500">Vehicle:</span>
                    <strong className="text-slate-900 font-semibold truncate">
                      {u.vehicle_no || 'No vehicle'}
                    </strong>
                    {u.vehicle_type && (
                      <span className="text-[10px] text-slate-500">({u.vehicle_type})</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">Account Status:</span>
              <button
                onClick={() => toggleUserActive(u.id)}
                className={`text-xs font-bold px-2 py-0.5 rounded-md transition ${
                  u.is_active
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {u.is_active ? 'Active' : 'Disabled'}
              </button>
            </div>
          </div>
        ))}
      </div>
    )}

      {/* Add / Edit User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingUser ? 'Edit User & Route' : 'Create New User / Sales Rep'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Error or Toast Feedback */}
            {formError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-red-700 text-xs">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveUser} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Nair"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address / Login ID *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="ramesh@mpfoods.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                    <span>{editingUser ? 'New Password' : 'Login Password *'}</span>
                    {editingUser && <span className="text-[10px] text-slate-400 font-normal">(Leave blank to keep)</span>}
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      required={!editingUser}
                      placeholder={editingUser ? '••••••••' : 'Min 6 characters'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2 pl-8 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                    />
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="+91 98765 00004"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Role"
                  icon={ShieldCheck}
                  variant="emerald"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'user' | 'super_admin')}
                  options={[
                    { value: 'user', label: 'User (Sales Representative / Driver)' },
                    { value: 'super_admin', label: 'Super Admin' },
                  ]}
                />
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Base Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    step="500"
                    placeholder="12000"
                    value={baseSalary}
                    onChange={(e) => setBaseSalary(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {role === 'user' && (
                <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200/70 space-y-3">
                  <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider">
                    Route & Vehicle Assignment
                  </h4>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assigned Route / Sales Area *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. South Beach Route, Market Junction"
                      value={assignedRoute}
                      onChange={(e) => setAssignedRoute(e.target.value)}
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Vehicle Registration No.
                      </label>
                      <input
                        type="text"
                        placeholder="KL-07-XX-0000"
                        value={vehicleNo}
                        onChange={(e) => setVehicleNo(e.target.value)}
                        className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <Select
                      label="Vehicle Type"
                      inputSize="sm"
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      options={[
                        { value: 'Van (Eeco)', label: 'Van (Eeco)' },
                        { value: 'Mini Truck (Ace)', label: 'Mini Truck (Ace)' },
                        { value: 'Three Wheeler / Auto', label: 'Three Wheeler / Auto' },
                        { value: 'Motorcycle / Delivery Bike', label: 'Motorcycle / Delivery Bike' },
                        { value: 'Other', label: 'Other' },
                      ]}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  disabled={formLoading}
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 px-4 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="flex-1 py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-md shadow-emerald-600/20 disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {formLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingUser ? 'Update User' : 'Create User & Access'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
