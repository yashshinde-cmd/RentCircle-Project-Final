import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck } from 'lucide-react'
import { RentCircleLogo } from '../components/RentCircleLogo'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'

export function LoginPage({ adminMode = false }) {
  const { login } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [remember, setRemember] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetSent, setResetSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const user = await login(email, password, remember, adminMode)
      toast(`Welcome back, ${user.full_name.split(' ')[0]}!`, 'success')
      navigate(adminMode || user.role === 'admin' ? '/admin' : '/dashboard')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgot = async (e) => {
    e.preventDefault()
    try {
      const res = await api.post('/auth/forgot-password', { email: resetEmail })
      setResetSent(true)
      toast(res.message, 'success')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <div className={`min-h-[82vh] flex items-center justify-center px-4 py-12 ${adminMode ? 'bg-navy-dark' : 'bg-surface'}`}>
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-card-hover border border-surface-line p-8"
      >
        <div className="flex justify-center mb-5">
          <RentCircleLogo dark={false} subtitle={adminMode ? 'Protected Admin Portal' : 'Student Sign In'} />
        </div>

        <h1 className="font-display text-2xl text-navy text-center">
          {adminMode ? 'Administrator Login' : 'Welcome Back'}
        </h1>
        <p className="text-xs text-ink-muted text-center mt-1 mb-6">
          {adminMode
            ? 'Authorized RentCircle moderators only. All sessions are audited.'
            : 'Sign in with your college email to rent or manage listings.'}
        </p>

        {!forgotOpen ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                {adminMode ? 'Admin Username or Email' : 'College Email'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type={adminMode ? 'text' : 'email'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={adminMode ? 'YS or admin@rentcircle.edu' : 'maya.lin@mit.edu'}
                  className="w-full pl-10 rounded-xl border-surface-line text-sm focus:border-teal focus:ring-teal"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 rounded-xl border-surface-line text-sm focus:border-teal focus:ring-teal"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-navy"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!adminMode && (
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-ink-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded text-teal focus:ring-teal"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="font-semibold text-teal hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              disabled={submitting}
              type="submit"
              className="w-full py-3 rounded-xl bg-navy hover:bg-navy-light disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              {adminMode && <ShieldCheck className="w-4 h-4 text-teal-container" />}
              {submitting ? 'Signing in...' : adminMode ? 'Sign in to Admin Portal' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </form>
        ) : (
          <form onSubmit={handleForgot} className="space-y-4">
            <h2 className="font-semibold text-sm text-navy">Reset your password</h2>
            {resetSent ? (
              <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                If an account matches <strong>{resetEmail}</strong>, a password reset link has been generated.
              </div>
            ) : (
              <>
                <input
                  required
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter your college email"
                  className="w-full rounded-xl border-surface-line text-sm"
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-teal text-white text-sm font-semibold">
                  Send Reset Link
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setForgotOpen(false)
                setResetSent(false)
              }}
              className="w-full text-xs font-semibold text-navy hover:underline"
            >
              Back to Login
            </button>
          </form>
        )}

        {/* Quick-fill demo credentials */}
        <div className="mt-6 pt-5 border-t border-surface-line text-xs text-ink-muted space-y-2">
          <div className="font-semibold text-ink">Demo Accounts (click to autofill):</div>
          {adminMode ? (
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setEmail('YS')
                  setPassword('YS28')
                }}
                className="w-full text-left px-3 py-2 rounded-xl bg-surface-low hover:bg-teal-soft/50 transition-colors font-mono text-[11px]"
              >
                Username: YS · Password: YS28
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@rentcircle.edu')
                  setPassword('Admin@12345')
                }}
                className="w-full text-left px-3 py-2 rounded-xl bg-surface-low hover:bg-teal-soft/50 transition-colors font-mono text-[11px]"
              >
                admin@rentcircle.edu · Admin@12345
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setEmail('maya.lin@mit.edu')
                  setPassword('Student@12345')
                }}
                className="w-full text-left px-3 py-2 rounded-xl bg-surface-low hover:bg-teal-soft/50 transition-colors font-mono text-[11px]"
              >
                Verified Owner: maya.lin@mit.edu / Student@12345
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('alex.rivera@harvard.edu')
                  setPassword('Student@12345')
                }}
                className="w-full text-left px-3 py-2 rounded-xl bg-surface-low hover:bg-teal-soft/50 transition-colors font-mono text-[11px]"
              >
                Renter: alex.rivera@harvard.edu / Student@12345
              </button>
            </div>
          )}
        </div>

        {!adminMode && (
          <p className="mt-5 text-center text-xs text-ink-muted">
            New to RentCircle?{' '}
            <Link to="/register" className="font-semibold text-teal hover:underline">
              Create a student account
            </Link>
          </p>
        )}
      </motion.div>
    </div>
  )
}
