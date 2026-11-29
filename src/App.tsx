import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './hooks/useAuth'
import { AppLayout } from './components/layout/AppLayout'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { LoginPage } from './pages/auth/LoginPage'

// Admin Pages
import { AdminDashboardPage } from './pages/admin/DashboardPage'
import { AdminProductsPage } from './pages/admin/ProductsPage'
import { AdminAssignmentsPage } from './pages/admin/AssignmentsPage'
import { AdminCreditShopsPage } from './pages/admin/CreditShopsPage'
import { AdminSettlementsPage } from './pages/admin/SettlementsPage'
import { AdminExpensesPage } from './pages/admin/ExpensesPage'
import { AdminSalariesPage } from './pages/admin/SalariesPage'
import { AdminReportsPage } from './pages/admin/ReportsPage'
import { AdminUsersPage } from './pages/admin/UsersPage'

// User (Sales Rep) Pages
import { UserDashboardPage } from './pages/user/UserDashboardPage'
import { UserCreditPage } from './pages/user/UserCreditPage'
import { DailyEntryPage } from './pages/user/DailyEntryPage'
import { UserHistoryPage } from './pages/user/MyHistoryPage'

// Intelligent Root Redirector based on user role
const RootRedirect: React.FC = () => {
  const { role, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-3 text-xs font-semibold text-slate-500">Loading MP Foods...</p>
      </div>
    )
  }

  if (!profile) {
    return <Navigate to="/login" replace />
  }

  return (
    <Navigate
      to={role === 'super_admin' ? '/admin/dashboard' : '/user/dashboard'}
      replace
    />
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Login Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Root Redirect */}
          <Route path="/" element={<RootRedirect />} />

          {/* Super Admin Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
            <Route element={<AppLayout />}>
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/products" element={<AdminProductsPage />} />
              <Route path="/admin/assignments" element={<AdminAssignmentsPage />} />
              <Route path="/admin/credit-shops" element={<AdminCreditShopsPage />} />
              <Route path="/admin/settlements" element={<AdminSettlementsPage />} />
              <Route path="/admin/expenses" element={<AdminExpensesPage />} />
              <Route path="/admin/salaries" element={<AdminSalariesPage />} />
              <Route path="/admin/reports" element={<AdminReportsPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
            </Route>
          </Route>

          {/* Field User (Sales Rep) Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['user']} />}>
            <Route element={<AppLayout />}>
              <Route path="/user/dashboard" element={<UserDashboardPage />} />
              <Route path="/user/credit" element={<UserCreditPage />} />
              <Route path="/user/daily-entry" element={<DailyEntryPage />} />
              <Route path="/user/history" element={<UserHistoryPage />} />
            </Route>
          </Route>

          {/* Catch-all Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
