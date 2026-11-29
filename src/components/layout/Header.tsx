import React from 'react'
import { useAuth } from '../../hooks/useAuth'
import { Menu, LogOut, Truck, MapPin } from 'lucide-react'

interface HeaderProps {
  onMenuClick: () => void
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { profile, role, signOut } = useAuth()

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      <div className="flex items-center gap-3">
        {/* Mobile hamburger for super_admin */}
        {role === 'super_admin' ? (
          <div className="flex items-center gap-2">
            <button
              onClick={onMenuClick}
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="h-9 px-2 py-0.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center lg:hidden shadow-xs">
              <img src="/logo.png" alt="MP FOODS" className="h-6 w-auto object-contain" />
            </div>
          </div>
        ) : (
          /* User view: route & vehicle info without logo */
          <div className="flex items-center gap-2.5">
            {profile?.vehicle_no && (
              <div className="leading-tight sm:hidden">
                <span className="font-bold text-xs text-slate-900 block truncate max-w-[150px]">
                  {profile.assigned_route || 'Route'}
                </span>
                <p className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-blue-600" />
                  {profile.vehicle_no}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Route & Vehicle Pills on desktop/tablet */}
        <div className="hidden sm:flex items-center gap-2">
          {profile?.assigned_route && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              Route: <strong className="font-semibold">{profile.assigned_route}</strong>
            </span>
          )}
          {profile?.vehicle_no && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200">
              <Truck className="w-3.5 h-3.5 text-blue-600" />
              Vehicle: <strong className="font-semibold">{profile.vehicle_no}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Right User info & Logout */}
      <div className="flex items-center gap-2.5 sm:gap-4">
        <div className="text-right">
          <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-tight truncate max-w-[120px] sm:max-w-none">
            {profile?.full_name || 'User'}
          </p>
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 capitalize">
            {role === 'super_admin' ? 'Super Admin' : 'Field Sales'}
          </p>
        </div>

        <button
          onClick={() => signOut()}
          title="Sign out"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  )
}
