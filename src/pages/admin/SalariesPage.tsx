import React, { useState, useEffect } from 'react'
import {
  Wallet,
  Coins,
  CheckCircle2,
  Clock,
  Search,
  TrendingUp,
  Package,
  X,
  CreditCard,
  FileSpreadsheet,
  Printer,
  RefreshCw
} from 'lucide-react'
import { Select } from '../../components/common/Select'
import { supabase } from '../../lib/supabase'
import type { SalaryRecord, Product } from '../../types'

export const AdminSalariesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'payroll' | 'commissions'>('payroll')

  const [salaries, setSalaries] = useState<SalaryRecord[]>([])
  const [productCommissions, setProductCommissions] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  const fetchSalariesAndProducts = async () => {
    try {
      setLoading(true)
      const [salRes, prodRes] = await Promise.all([
        supabase.from('salary_records').select('*'),
        supabase.from('products').select('*').eq('is_active', true)
      ])

      if (salRes.data) {
        setSalaries(salRes.data as SalaryRecord[])
      }
      if (prodRes.data) {
        setProductCommissions(prodRes.data as Product[])
      }
    } catch (err: any) {
      console.error('Fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSalariesAndProducts()
  }, [])

  const [selectedSalary, setSelectedSalary] = useState<SalaryRecord | null>(null)
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [successToast, setSuccessToast] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const totalBaseSalary = salaries.reduce((sum, s) => sum + s.base_salary, 0)
  const totalCommission = salaries.reduce((sum, s) => sum + s.total_commission_earned, 0)
  const totalNetPayable = salaries.reduce((sum, s) => sum + s.net_payable, 0)

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-500 gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Loading payroll & commissions...</p>
      </div>
    )
  }

  const handlePaySalary = async (id: string) => {
    const paidDate = new Date().toLocaleDateString('en-IN')
    setSalaries(
      salaries.map((s) =>
        s.id === id
          ? {
              ...s,
              status: 'paid',
              paid_date: paidDate,
              payment_method: paymentMethod,
            }
          : s
      )
    )
    await supabase
      .from('salary_records')
      .update({
        status: 'paid',
        paid_date: paidDate,
        payment_method: paymentMethod,
      })
      .eq('id', id)
    setSelectedSalary(null)
    setSuccessToast('Salary & Commission payout marked as Paid!')
    setTimeout(() => setSuccessToast(null), 4000)
  }

  const handleUpdateCommission = async (id: string, newRate: number) => {
    const val = Math.max(0, isNaN(newRate) ? 0 : newRate)
    setProductCommissions(
      productCommissions.map((p) =>
        p.id === id ? { ...p, commission_per_unit: val } : p
      )
    )
    await supabase.from('products').update({ commission_per_unit: val }).eq('id', id)
  }

  // Export to Excel-compatible CSV with UTF-8 BOM
  const handleExportExcel = () => {
    const headers = [
      'Employee Name',
      'Route Area',
      'Vehicle No',
      'Month / Year',
      'Base Salary (INR)',
      'Total Units Sold',
      'Commission Earned (INR)',
      'Deductions (INR)',
      'Net Payable (INR)',
      'Payment Status',
      'Paid Date',
      'Payment Method',
    ]

    const rows = salaries.map((s) => [
      `"${s.user_name.replace(/"/g, '""')}"`,
      `"${s.route.replace(/"/g, '""')}"`,
      `"${(s.vehicle_no || 'N/A').replace(/"/g, '""')}"`,
      `"${s.month_year}"`,
      s.base_salary,
      s.total_units_sold,
      s.total_commission_earned,
      s.deductions,
      s.net_payable,
      `"${s.status.toUpperCase()}"`,
      `"${s.paid_date || 'N/A'}"`,
      `"${(s.payment_method || 'N/A').replace(/"/g, '""')}"`,
    ])

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `MP_Foods_Payroll_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    setSuccessToast('Exported payroll spreadsheet successfully!')
    setTimeout(() => setSuccessToast(null), 3000)
  }

  // Download / Print as formatted PDF statement
  const handleDownloadPdf = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      alert('Please allow popups to download/print the PDF.')
      return
    }

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>MP Foods - Payroll & Commission Statement</title>
          <style>
            @page { size: A4 landscape; margin: 15mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #1e293b; padding: 20px; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #059669; padding-bottom: 12px; margin-bottom: 20px; }
            .brand h1 { margin: 0; color: #059669; font-size: 24px; font-weight: 800; }
            .brand p { margin: 2px 0 0; color: #64748b; font-size: 12px; font-weight: 600; text-transform: uppercase; }
            .meta { text-align: right; font-size: 12px; color: #64748b; }
            .kpis { display: flex; gap: 15px; margin-bottom: 20px; }
            .kpi-card { flex: 1; padding: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; }
            .kpi-label { font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 700; }
            .kpi-value { font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th { background: #f1f5f9; color: #475569; font-weight: 700; text-align: left; padding: 10px; border-bottom: 1px solid #cbd5e1; }
            td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .status-paid { color: #059669; font-weight: 700; background: #ecfdf5; padding: 3px 8px; border-radius: 12px; display: inline-block; }
            .status-pending { color: #d97706; font-weight: 700; background: #fffbeb; padding: 3px 8px; border-radius: 12px; display: inline-block; }
            .footer { margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 15px; display: flex; justify-content: space-between; font-size: 11px; color: #94a3b8; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="brand">
              <h1>MP FOODS</h1>
              <p>Staff Payroll & Product Commission Statement</p>
            </div>
            <div class="meta">
              <p><strong>Generated:</strong> ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
              <p><strong>Total Employees:</strong> ${salaries.length}</p>
            </div>
          </div>

          <div class="kpis">
            <div class="kpi-card">
              <div class="kpi-label">Total Base Salaries</div>
              <div class="kpi-value">₹ ${totalBaseSalary.toLocaleString('en-IN')}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Total Commission Earned</div>
              <div class="kpi-value" style="color: #059669;">₹ ${totalCommission.toLocaleString('en-IN')}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Total Net Disbursable</div>
              <div class="kpi-value">₹ ${totalNetPayable.toLocaleString('en-IN')}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Employee / Route</th>
                <th>Vehicle</th>
                <th>Period</th>
                <th class="text-right">Base Salary</th>
                <th class="text-center">Units Sold</th>
                <th class="text-right">Commission</th>
                <th class="text-right">Deductions</th>
                <th class="text-right">Net Payable</th>
                <th class="text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              ${salaries
                .map(
                  (s) => `
                <tr>
                  <td><strong>${s.user_name}</strong><br/><span style="color:#64748b; font-size:10px;">${s.route}</span></td>
                  <td>${s.vehicle_no || 'N/A'}</td>
                  <td>${s.month_year}</td>
                  <td class="text-right">₹${s.base_salary.toLocaleString('en-IN')}</td>
                  <td class="text-center">${s.total_units_sold.toLocaleString('en-IN')} pkts</td>
                  <td class="text-right" style="color:#059669; font-weight:600;">+₹${s.total_commission_earned.toLocaleString('en-IN')}</td>
                  <td class="text-right" style="color:#e11d48;">${s.deductions > 0 ? `-₹${s.deductions}` : '—'}</td>
                  <td class="text-right" style="font-weight:800; font-size:13px;">₹${s.net_payable.toLocaleString('en-IN')}</td>
                  <td class="text-center">
                    <span class="${s.status === 'paid' ? 'status-paid' : 'status-pending'}">
                      ${s.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>

          <div class="footer">
            <span>MP Foods Managing & Distribution ERP</span>
            <span>Authorized Signature: __________________________</span>
          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `

    printWindow.document.open()
    printWindow.document.write(html)
    printWindow.document.close()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Salaries & Commissions Management</h1>
          <p className="text-sm text-slate-500">
            Set product selling commission rates, track monthly driver earnings, and process salary disbursements.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            onClick={() => setActiveTab('payroll')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'payroll'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Staff Payroll & Earnings
          </button>
          <button
            onClick={() => setActiveTab('commissions')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'commissions'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Product Commission Settings
          </button>
        </div>
      </div>

      {successToast && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
          <p className="font-semibold text-xs">{successToast}</p>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Payroll Payable
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            ₹ {totalNetPayable.toLocaleString('en-IN')}
          </p>
          <span className="text-xs text-slate-400 font-medium">Base Salaries + Commissions</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Commission Earned
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-700 mt-2">
            ₹ {totalCommission.toLocaleString('en-IN')}
          </p>
          <span className="text-xs text-slate-400 font-medium">Earned by selling products</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Base Salaries
            </span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            ₹ {totalBaseSalary.toLocaleString('en-IN')}
          </p>
          <span className="text-xs text-slate-400 font-medium">Fixed monthly staff compensation</span>
        </div>
      </div>

      {activeTab === 'payroll' ? (
        /* Staff Payroll Tab */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Staff Salary & Commission Sheet</h2>
              <p className="text-xs text-slate-500">
                Calculated based on fixed base salary + itemized product units sold on the road
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
              <div className="relative w-full sm:w-56">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search staff, route..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Export Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportExcel}
                  title="Export to Excel / CSV"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold shadow-xs transition"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  title="Download / Print PDF Statement"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  <span>PDF</span>
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3">Salesperson / Route</th>
                  <th className="px-6 py-3 text-right">Base Salary</th>
                  <th className="px-6 py-3 text-center">Units Sold</th>
                  <th className="px-6 py-3 text-right">Commission Earned</th>
                  <th className="px-6 py-3 text-right">Deductions</th>
                  <th className="px-6 py-3 text-right">Total Net Payable</th>
                  <th className="px-6 py-3 text-center">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {salaries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-slate-400 text-xs">
                      No salary records generated yet. Monthly payouts and commission summaries will appear here as driver settlements are verified.
                    </td>
                  </tr>
                ) : (
                  salaries
                    .filter((s) => s.user_name.toLowerCase().includes(search.toLowerCase()))
                    .map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-900">{s.user_name}</p>
                        <p className="text-xs text-slate-500">
                          📍 {s.route} • 🚐 {s.vehicle_no || 'N/A'}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-right font-medium text-slate-700">
                        ₹{s.base_salary.toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold whitespace-nowrap">
                          {s.total_units_sold.toLocaleString('en-IN')}&nbsp;pkts
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-emerald-700">
                        + ₹{s.total_commission_earned.toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-4 text-right text-xs text-rose-600 font-medium">
                        {s.deductions > 0 ? `- ₹${s.deductions}` : '—'}
                      </td>
                      <td className="px-6 py-4 text-right font-black text-slate-900 text-base">
                        ₹ {s.net_payable.toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                            s.status === 'paid'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {s.status === 'paid' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                          )}
                          {s.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {s.status === 'pending' ? (
                          <button
                            onClick={() => setSelectedSalary(s)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
                          >
                            Disburse
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium">
                            Paid on {s.paid_date}
                          </span>
                        )}
                      </td>
                    </tr>
                  )))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Commission Settings Tab */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">Product Commission Rates Matrix</h2>
            <p className="text-xs text-slate-500">
              Configure how much cash a salesperson earns for every single packet/unit sold on the road
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3">Product Name</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3 text-right">Selling Price</th>
                  <th className="px-6 py-3 text-center">Commission per Unit Sold (₹)</th>
                  <th className="px-6 py-3 text-right">Driver Margin %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {productCommissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-xs">
                      No products found. Register bakery products in the Products page to configure unit commissions.
                    </td>
                  </tr>
                ) : (
                  productCommissions.map((prod) => {
                  const price = prod.unit_price || 1
                  const comm = prod.commission_per_unit || 0
                  const marginPercent = ((comm / price) * 100).toFixed(1)
                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4 font-semibold text-slate-900 flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                          <Package className="w-4 h-4" />
                        </div>
                        {prod.name}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {prod.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-medium">₹{prod.unit_price}</td>
                      <td className="px-6 py-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-emerald-700 font-bold">₹</span>
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            value={prod.commission_per_unit === 0 ? '' : prod.commission_per_unit}
                            placeholder="0"
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              const raw = e.target.value.trim()
                              const parsed = raw === '' ? 0 : parseFloat(raw)
                              handleUpdateCommission(prod.id, isNaN(parsed) ? 0 : parsed)
                            }}
                            className="w-24 px-3 py-1.5 text-center font-bold bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-950 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder:text-slate-400"
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-emerald-700">
                        {marginPercent}%
                      </td>
                    </tr>
                  )
                }))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Disburse Modal */}
      {selectedSalary && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Process Salary & Commission Payout</h3>
              <button
                onClick={() => setSelectedSalary(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-4 space-y-2 text-xs">
              <p className="flex justify-between">
                <span className="text-slate-500">Employee:</span>
                <strong className="text-slate-900">{selectedSalary.user_name}</strong>
              </p>
              <p className="flex justify-between">
                <span className="text-slate-500">Month:</span>
                <span className="font-medium text-slate-700">{selectedSalary.month_year}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-slate-500">Base Monthly Salary:</span>
                <span className="font-medium text-slate-900">₹{selectedSalary.base_salary.toLocaleString('en-IN')}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-emerald-700 font-semibold">(+) Commissions Earned:</span>
                <strong className="text-emerald-700">+ ₹{selectedSalary.total_commission_earned.toLocaleString('en-IN')}</strong>
              </p>
              {selectedSalary.deductions > 0 && (
                <p className="flex justify-between">
                  <span className="text-rose-600">(-) Deductions / Advance:</span>
                  <strong className="text-rose-600">- ₹{selectedSalary.deductions.toLocaleString('en-IN')}</strong>
                </p>
              )}
              <div className="pt-2 border-t border-slate-100 flex justify-between text-sm font-black">
                <span>Net Disbursement Amount:</span>
                <span className="text-emerald-700 text-base">₹{selectedSalary.net_payable.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="mt-4">
              <Select
                label="Payment Method"
                icon={CreditCard}
                variant="emerald"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                options={[
                  { value: 'Cash', label: 'Cash Handover' },
                  { value: 'Bank Transfer (NEFT/IMPS)', label: 'Bank Transfer (NEFT/IMPS)' },
                  { value: 'UPI Payment', label: 'UPI Payment (GPay/PhonePe)' },
                  { value: 'Cheque', label: 'Cheque' },
                ]}
              />
            </div>

            <div className="flex items-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => setSelectedSalary(null)}
                className="flex-1 py-2 px-4 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handlePaySalary(selectedSalary.id)}
                className="flex-1 py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-md shadow-emerald-600/20"
              >
                Confirm Disbursement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
