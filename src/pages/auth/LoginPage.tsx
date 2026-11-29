import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { LogIn, ShieldAlert } from 'lucide-react'

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadingStatus, setLoadingStatus] = useState('Verifying credentials...')

  const { signIn } = useAuth()
  const navigate = useNavigate()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setIsSubmitting(true)
    setLoadingStatus('Starting engine & verifying credentials...')

    const loginPromise = signIn(email, password)
    const timerPromise = new Promise((res) => setTimeout(res, 1200))

    const [{ error }] = await Promise.all([loginPromise, timerPromise])

    if (error) {
      setIsSubmitting(false)
      setErrorMsg(error.message || 'Failed to sign in. Please check your credentials.')
      return
    }

    setLoadingStatus('Loading routes & dispatching...')
    await new Promise((res) => setTimeout(res, 600))
    setIsSubmitting(false)

    // Default redirect to home which auto routes based on role
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-slate-50 to-teal-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="flex flex-col items-center justify-center">
            <div className="p-3 bg-slate-900 rounded-2xl shadow-xl shadow-slate-900/15 border border-slate-800 flex items-center justify-center">
              <img src="/logo.png" alt="MP FOODS" className="h-16 w-auto object-contain drop-shadow" />
            </div>
            <p className="text-xs text-emerald-700 font-bold uppercase tracking-wider mt-3">
              Managing & Distribution System
            </p>
          </div>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
          <div className="bg-white py-8 px-6 shadow-xl rounded-2xl sm:px-10 border border-slate-100">
            <h2 className="text-lg font-semibold text-slate-800 mb-6 text-center">
              Sign in to your account
            </h2>

            {errorMsg && (
              <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-red-700 text-sm">
                <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleLogin}>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@mpfoods.com"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 font-medium text-sm shadow-md shadow-emerald-600/20 transition disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>

        {/* MP Foods Van Driving Loading Overlay */}
        {isSubmitting && (
          <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center p-4 transition-all animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-slate-100 flex flex-col items-center text-center overflow-hidden relative">
              {/* Header Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold tracking-wide uppercase mb-6">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                MP Foods
              </div>

              {/* Animation Scene */}
              <div className="relative w-full h-36 flex flex-col items-center justify-end overflow-hidden mb-6 bg-gradient-to-b from-slate-50 to-emerald-50/40 rounded-2xl border border-slate-100">
                {/* Speed / wind lines trailing behind */}
                <div className="absolute left-4 top-14 flex flex-col gap-1.5 opacity-60">
                  <div className="h-0.5 w-12 bg-emerald-400 rounded-full animate-wind-puff" />
                  <div className="h-0.5 w-8 bg-emerald-500 rounded-full animate-wind-puff [animation-delay:0.15s]" />
                  <div className="h-0.5 w-14 bg-emerald-300 rounded-full animate-wind-puff [animation-delay:0.3s]" />
                </div>

                {/* Driving MP Foods Van with suspension bounce */}
                <div className="relative z-10 animate-van-bounce mb-1">
                  <img
                    src="/mp-foods-van.png"
                    alt="MP Foods Delivery Van"
                    className="w-52 h-auto object-contain drop-shadow-md select-none pointer-events-none"
                  />
                </div>

                {/* Road with moving road dashes */}
                <div className="w-full h-4 bg-slate-800 relative overflow-hidden flex items-center shadow-inner">
                  <div className="flex w-[200%] animate-road-move">
                    {[...Array(16)].map((_, i) => (
                      <div key={i} className="flex-1 flex justify-center">
                        <div className="w-6 h-1 bg-amber-400 rounded-sm" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Status text */}
              <h3 className="text-base font-bold text-slate-800 mb-1">
                Dispatching Session
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {loadingStatus}
              </p>

              {/* Loading progress bar indicator */}
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-5">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full animate-pulse w-3/4" />
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

