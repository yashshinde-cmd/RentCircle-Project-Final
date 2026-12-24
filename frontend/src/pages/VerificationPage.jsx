import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BadgeCheck, Clock, AlertCircle, Upload, FileText } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function VerificationPage() {
  const { user, loadUser } = useAuth()
  const { toast } = useToast()

  const [statusData, setStatusData] = useState(null)
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    college_name: user?.college_name || '',
    college_email: user?.email || '',
    student_id: user?.student_id || '',
  })
  const [docFile, setDocFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const refresh = () => {
    api.get('/users/verification').then((res) => setStatusData(res.data)).catch(() => {})
  }

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || '',
        college_name: user.college_name || '',
        college_email: user.email || '',
        student_id: user.student_id || '',
      })
      refresh()
    }
  }, [user])

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <h2 className="font-display text-2xl text-navy">Sign in required</h2>
        <p className="text-sm text-ink-muted mt-1">Please sign in to submit student ID verification.</p>
        <Link to="/login" className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold">Go to Login</Link>
      </div>
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!docFile) {
      toast('Please upload your student ID image or PDF.', 'error')
      return
    }
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('full_name', form.full_name)
      fd.append('college_name', form.college_name)
      fd.append('college_email', form.college_email)
      fd.append('student_id', form.student_id)
      fd.append('document', docFile)
      await api.upload('/users/verification', fd)
      toast('Verification submitted for admin review!', 'success')
      setDocFile(null)
      refresh()
      loadUser()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const st = statusData?.verification_status || user.verification_status

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="font-display text-3xl text-navy">Student Verification</h1>
        <p className="text-sm text-ink-muted mt-1">Verify your campus ID to unlock product listing and the Verified Student badge.</p>
      </div>

      {/* Status Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl border p-5 flex items-start gap-3 ${
          st === 'approved'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : st === 'pending'
            ? 'bg-amber-50 border-amber-200 text-amber-900'
            : st === 'rejected' || st === 'info_requested'
            ? 'bg-rose-50 border-rose-200 text-rose-900'
            : 'bg-white border-surface-line text-navy'
        }`}
      >
        {st === 'approved' ? (
          <BadgeCheck className="w-6 h-6 text-emerald-600 shrink-0" />
        ) : st === 'pending' ? (
          <Clock className="w-6 h-6 text-amber-600 shrink-0" />
        ) : (
          <AlertCircle className="w-6 h-6 shrink-0" />
        )}
        <div>
          <div className="font-semibold capitalize">
            Status: {st.replace('_', ' ')}
          </div>
          <p className="text-xs mt-1 opacity-90">
            {st === 'approved' && 'You are verified! You can list products and earn money renting gear on campus.'}
            {st === 'pending' && 'Your submission is under review by our campus moderation team.'}
            {(st === 'rejected' || st === 'info_requested') &&
              (statusData?.latest?.admin_feedback || 'Please upload a clearer student ID card and resubmit.')}
            {st === 'unverified' && 'Submit your student details and a clear photo or PDF of your valid campus ID.'}
          </p>
        </div>
      </motion.div>

      {/* Form */}
      {st !== 'approved' && (
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-surface-line shadow-card p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-xl text-navy">Submit Verification Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">College / University</label>
              <input required value={form.college_name} onChange={(e) => setForm({ ...form, college_name: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">College Email</label>
              <input required type="email" value={form.college_email} onChange={(e) => setForm({ ...form, college_email: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Student ID Number</label>
              <input required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className="w-full rounded-xl border-surface-line text-sm font-mono" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Upload Student ID Card (PNG, JPG, PDF · max 8MB)</label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-surface-line hover:border-teal rounded-2xl p-6 cursor-pointer bg-surface-low transition-colors">
              <Upload className="w-6 h-6 text-teal mb-2" />
              <span className="text-sm font-semibold text-navy">
                {docFile ? docFile.name : 'Click to upload student ID document'}
              </span>
              <span className="text-xs text-ink-soft mt-0.5">Private & encrypted — visible only to campus admins</span>
              <input type="file" accept=".png,.jpg,.jpeg,.pdf" className="hidden" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
            </label>
          </div>

          <button
            disabled={submitting}
            type="submit"
            className="w-full py-3 rounded-xl bg-teal-accent hover:bg-teal disabled:opacity-60 text-white font-semibold text-sm transition-colors"
          >
            {submitting ? 'Submitting...' : st === 'pending' ? 'Resubmit Verification' : 'Submit Verification'}
          </button>
        </form>
      )}

      {statusData?.history?.length > 0 && (
        <div className="bg-white rounded-3xl border border-surface-line shadow-card p-6">
          <h3 className="font-display text-lg text-navy mb-3">Submission History</h3>
          <div className="space-y-2.5">
            {statusData.history.map((h) => (
              <div key={h.id} className="flex items-center justify-between text-sm bg-surface-low rounded-xl px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-teal" />
                  <div>
                    <div className="font-semibold">{h.college_name} · <span className="font-mono text-xs">{h.student_id}</span></div>
                    <div className="text-xs text-ink-soft">{h.submitted_at?.slice(0, 10)}</div>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-white border border-surface-line">
                  {h.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
