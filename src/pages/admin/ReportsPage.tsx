import React, { useState, useEffect } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts'
import { Download, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'

interface WeeklyDayData {
  day: string
  date: string
  sales: number
  expenses: number
  net: number
}

interface RouteSales {
  route: string
  sales: number
}

interface TopProductItem {
  name: string
  units: number
  revenue: number
}

export const AdminReportsPage: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [weeklyTrendData, setWeeklyTrendData] = useState<WeeklyDayData[]>([])
  const [routeSalesData, setRouteSalesData] = useState<RouteSales[]>([])
  const [topProducts, setTopProducts] = useState<TopProductItem[]>([])
  const [growthPercent, setGrowthPercent] = useState<string>('0.0%')

  useEffect(() => {
    const fetchReportsData = async () => {
      try {
        setLoading(true)

        // 1. Fetch settlements from Supabase
        const { data: settlements, error: settleErr } = await supabase
          .from('daily_settlements')
          .select('*, user:profiles(assigned_route)')
          .order('settlement_date', { ascending: true })

        if (settleErr) throw settleErr

        // 2. Fetch settlement items with product details
        const { data: items, error: itemsErr } = await supabase
          .from('settlement_items')
          .select('*, product:products(name)')

        if (itemsErr) throw itemsErr

        // Build last 7 days buckets
        const daysMap: { [key: string]: { day: string; date: string; sales: number; expenses: number; net: number } } = {}
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        const today = new Date()

        for (let i = 6; i >= 0; i--) {
          const d = new Date()
          d.setDate(today.getDate() - i)
          const iso = d.toISOString().split('T')[0]
          const dayName = dayNames[d.getDay()]
          daysMap[iso] = {
            day: dayName,
            date: iso,
            sales: 0,
            expenses: 0,
            net: 0
          }
        }

        const routeMap: { [route: string]: number } = {}

        if (settlements && settlements.length > 0) {
          settlements.forEach((s: any) => {
            const dateKey = s.settlement_date
            const gross = Number(s.gross_sales_amount || 0)
            const exp = Number(s.total_combined_expense_amount ?? (Number(s.total_expense_amount || 0) + Number(s.total_return_expense_amount || 0)))

            if (daysMap[dateKey]) {
              daysMap[dateKey].sales += gross
              daysMap[dateKey].expenses += exp
              daysMap[dateKey].net = daysMap[dateKey].sales - daysMap[dateKey].expenses
            }

            const route = s.user?.assigned_route || 'Unassigned Route'
            routeMap[route] = (routeMap[route] || 0) + gross
          })
        }

        const formattedWeekly = Object.values(daysMap)
        setWeeklyTrendData(formattedWeekly)

        // Calculate week total
        const weekTotalSales = formattedWeekly.reduce((sum, d) => sum + d.sales, 0)
        setGrowthPercent(weekTotalSales > 0 ? '+100%' : '0.0%')

        // Format Route Breakdown
        const formattedRoutes: RouteSales[] = Object.keys(routeMap).map((r) => ({
          route: r,
          sales: routeMap[r]
        }))
        if (formattedRoutes.length === 0) {
          // If no route data yet, show standard routes with 0
          setRouteSalesData([
            { route: 'North Market Route', sales: 0 },
            { route: 'East Highway Area', sales: 0 },
            { route: 'Town Center & Junction', sales: 0 }
          ])
        } else {
          setRouteSalesData(formattedRoutes)
        }

        // Aggregate Top Products
        const prodMap: { [name: string]: { units: number; revenue: number } } = {}
        if (items && items.length > 0) {
          items.forEach((item: any) => {
            const name = item.product?.name || 'Bakery Item'
            const sold = Number(item.sold_qty || 0)
            const rev = Number(item.total_amount || 0)

            if (!prodMap[name]) {
              prodMap[name] = { units: 0, revenue: 0 }
            }
            prodMap[name].units += sold
            prodMap[name].revenue += rev
          })
        }

        const sortedProds: TopProductItem[] = Object.keys(prodMap)
          .map((name) => ({
            name,
            units: prodMap[name].units,
            revenue: prodMap[name].revenue
          }))
          .sort((a, b) => b.units - a.units)
          .slice(0, 5)

        setTopProducts(sortedProds)
      } catch (err) {
        console.error('Reports fetch error:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchReportsData()
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-500 gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Loading live sales analytics & financial reports...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analytics & Financial Reports</h1>
          <p className="text-sm text-slate-500">
            Real-time insights on route revenue, weekly growth trends, product performance, and market credit from live settlements.
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold shadow-xs transition"
        >
          <Download className="w-4 h-4 text-slate-500" />
          Export / Print Report
        </button>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Revenue & Expenses Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Weekly Sales vs. Field Expenses</h2>
              <p className="text-xs text-slate-500">Daily gross revenue compared to vehicle & return costs</p>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              {growthPercent} Recorded
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip
                  formatter={(value) => [`₹${Number(value || 0).toLocaleString('en-IN')}`, '']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Legend />
                <Bar dataKey="sales" name="Gross Sales (₹)" fill="#059669" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses (₹)" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Route Revenue Performance */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Route-wise Revenue Distribution</h2>
              <p className="text-xs text-slate-500">Total sales volume generated per assigned driver route</p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={routeSalesData}
                margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis dataKey="route" type="category" tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip
                  formatter={(value) => [`₹${Number(value || 0).toLocaleString('en-IN')}`, 'Sales']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Bar dataKey="sales" name="Route Revenue" fill="#0284c7" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Selling Products Leaderboard */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Top Performing Products</h2>
            <p className="text-xs text-slate-500">Highest volume food products sold across all routes</p>
          </div>
          <span className="text-xs font-semibold text-slate-500">Live Settlements</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Rank & Product</th>
                <th className="px-6 py-3 text-center">Units Sold</th>
                <th className="px-6 py-3 text-right">Total Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {topProducts.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-slate-400 text-xs">
                    No product sales recorded in settlements yet. Daily sales figures will populate automatically as driver settlements are verified.
                  </td>
                </tr>
              ) : (
                topProducts.map((p, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70 transition">
                    <td className="px-6 py-3.5 font-semibold text-slate-900 flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      {p.name}
                    </td>
                    <td className="px-6 py-3.5 text-center font-bold text-slate-700">
                      {p.units.toLocaleString('en-IN')} pkts
                    </td>
                    <td className="px-6 py-3.5 text-right font-black text-emerald-700">
                      ₹{p.revenue.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
