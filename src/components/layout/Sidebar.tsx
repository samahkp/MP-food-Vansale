import React from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Store,
  CheckCircle2,
  Receipt,
  BarChart3,
  Users,
  Wallet,
  History,
  X,
  Truck
} from 'lucide-react'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { role, profile } = useAuth()

  const adminNavItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Products', path: '/admin/products', icon: Package },
    { label: 'Assignments', path: '/admin/assignments', icon: ClipboardList },
    { label: 'Credit Shops', path: '/admin/credit-shops', icon: Store },
    { label: 'Settlements', path: '/admin/settlements', icon: CheckCircle2 },
    { label: 'Expenses', path: '/admin/expenses', icon: Receipt },
    { label: 'Salaries & Commission', path: '/admin/salaries', icon: Wallet },
    { label: 'Reports', path: '/admin/reports', icon: BarChart3 },
    { label: 'Staff / Users', path: '/admin/users', icon: Users },
  ]

  const userNavItems = [
    { label: 'Assigned Stock', path: '/user/dashboard', icon: LayoutDashboard },
    { label: 'Route & Credit Shops', path: '/user/credit', icon: Store },
    { label: 'Daily Entry / Checkout', path: '/user/daily-entry', icon: CheckCircle2 },
    { label: 'My History', path: '/user/history', icon: History },
  ]

  const navItems = role === 'super_admin' ? adminNavItems : userNavItems

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="MP FOODS"
              className="h-10 w-auto max-w-[110px] object-contain drop-shadow"
            />
            <div className="border-l border-slate-800 pl-2.5">
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">
                Distribution
              </span>
              <span className="text-[10px] text-slate-400 font-medium block">
                ERP Portal
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Badge Info on Sidebar */}
        <div className="px-4 py-3 mx-3 my-3 rounded-xl bg-slate-800/70 border border-slate-700/60">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
              {profile?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-white truncate">
                {profile?.full_name || 'User'}
              </p>
              <span className="inline-block text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300">
                {role === 'super_admin' ? 'Super Admin' : 'Sales Representative'}
              </span>
            </div>
          </div>

          {/* User Route / Vehicle info */}
          {profile?.assigned_route && (
            <div className="mt-2.5 pt-2 border-t border-slate-700/50 flex flex-col gap-1 text-[11px] text-slate-300">
              <div className="flex items-center gap-1.5 text-slate-400">
                <span className="text-emerald-400">📍</span>
                <span className="truncate">{profile.assigned_route}</span>
              </div>
              {profile.vehicle_no && (
                <div className="flex items-center gap-1.5 text-slate-400">
                  <Truck className="w-3.5 h-3.5 text-blue-400" />
                  <span className="truncate">{profile.vehicle_no}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* Footer info */}
        <div className="p-4 border-t border-slate-800 text-[11px] text-slate-500 text-center">
          MP Foods Managing App v1.0
        </div>
      </aside>
    </>
  )
}

