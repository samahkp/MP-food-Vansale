import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  Package,
  Store,
  CheckCircle2,
  History
} from 'lucide-react'

export const UserBottomNav: React.FC = () => {
  const navItems = [
    {
      label: 'My Stock',
      path: '/user/dashboard',
      icon: Package,
    },
    {
      label: 'Shops & Credit',
      path: '/user/credit',
      icon: Store,
    },
    {
      label: 'Daily Settle',
      path: '/user/daily-entry',
      icon: CheckCircle2,
    },
    {
      label: 'History',
      path: '/user/history',
      icon: History,
    },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] px-2 py-1.5 flex items-center justify-around safe-bottom md:hidden">
      {navItems.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `group flex flex-col items-center justify-center flex-1 py-1 px-2 rounded-xl text-[11px] font-semibold transition-all duration-150 ${
                isActive
                  ? 'text-emerald-700 font-bold'
                  : 'text-slate-500 hover:text-emerald-700'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`p-1.5 rounded-xl transition-all duration-150 ${
                    isActive
                      ? 'bg-emerald-100 text-emerald-700 shadow-xs scale-105'
                      : 'text-slate-500 group-hover:bg-emerald-50/70 group-hover:text-emerald-700'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="mt-0.5 leading-tight tracking-tight text-[10px] truncate max-w-[70px]">
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}

