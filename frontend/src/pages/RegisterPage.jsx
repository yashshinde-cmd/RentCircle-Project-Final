import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { RentCircleLogo } from '../components/RentCircleLogo'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function RegisterPage() {
  const { register } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    college_name: 'KBT College of Engineering, Nashik',
    student_id: '',
    password: '',
    confirmPassword: '',
    role: 'owner',
  })
  const [showPw, setShowPw] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const strength = useMemo(() => {
    const p = form.password
    let score = 0
    if (p.length >= 8) score++
    if (/[A-Z]/.test(p)) score++
    if (/[0-9]/.test(p)) score++
    if (/[^A-Za-z0-9]/.test(p)) score++
    return score
  }, [form.password])

  const strengthLabel = ['Too weak', 'Weak', 'Fair', 'Strong', 'Very strong'][strength]
  const strengthColor = ['bg-rose-400', 'bg-rose-500', 'bg-amber-500', 'bg-teal-accent', 'bg-emerald-600'][strength]

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) {
      toast('Passwords do not match.', 'error')
      return
    }
    setSubmitting(true)
    try {
      await register({
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        college_name: form.college_name,
        student_id: form.student_id,
        password: form.password,
        role: form.role,
      })
      toast('Account created! Next step: verify your student ID.', 'success')
      navigate('/verification')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-10 bg-surface">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl bg-white rounded-3xl shadow-card-hover border border-surface-line p-8"
      >
        <div className="flex justify-center mb-4">
          <RentCircleLogo dark={false} subtitle="Join Your Campus Circle" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl text-navy text-center">Create Student Account</h1>
        <p className="text-xs text-ink-muted text-center mt-1 mb-6">
          Rent smarter, list your gear, and connect with verified students on campus.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" placeholder='Enter  Full Name'/>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">College Email</label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" placeholder='Enter  College Email'/>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile Number</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" placeholder='Enter  Mobile No'/>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">College Name</label>
              <input required value={form.college_name} onChange={(e) => setForm({ ...form, college_name: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" placeholder='Enter College Name' />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Student ID</label>
              <input value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className="w-full rounded-xl border-surface-line text-sm font-mono"  placeholder='Enter Student ID'/>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Primary Use</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full rounded-xl border-surface-line text-sm">
                <option value="owner">Rent & List Products (Lender)</option>
                <option value="customer">Rent Products Only (Customer)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Password</label>
              <div className="relative">
                <input required minLength={8} type={showPw ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full pr-9 rounded-xl border-surface-line text-sm" placeholder='Enter Password'/>
                <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {form.password && (
                <div className="mt-1.5">
                  <div className="h-1.5 rounded-full bg-surface-container overflow-hidden">
                    <div className={`h-full transition-all duration-300 ${strengthColor}`} style={{ width: `${(strength / 4) * 100}%` }} />
                  </div>
                  <div className="text-[10px] text-ink-muted mt-0.5">{strengthLabel}</div>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Confirm Password</label>
              <input required type={showPw ? 'text' : 'password'} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" placeholder='Enter Confirm Password' />
              {form.confirmPassword && form.confirmPassword === form.password && (
                <div className="text-[10px] text-emerald-700 mt-0.5 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Passwords match
                </div>
              )}
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.98 }}
            disabled={submitting}
            type="submit"
            className="w-full py-3 rounded-xl bg-teal-accent hover:bg-teal disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors mt-2"
          >
            {submitting ? 'Creating Account...' : 'Create Account & Verify ID'} <ArrowRight className="w-4 h-4" />
          </motion.button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-navy hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
