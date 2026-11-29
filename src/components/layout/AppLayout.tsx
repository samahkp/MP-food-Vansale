import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { UserBottomNav } from './UserBottomNav'
import { useAuth } from '../../hooks/useAuth'

export const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { role } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main
          className={`flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto ${
            role === 'user' ? 'pb-24 md:pb-8' : 'pb-8'
          }`}
        >
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation Bar for User / Sales Rep */}
        {role === 'user' && <UserBottomNav />}
      </div>
    </div>
  )
}
