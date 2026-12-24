import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, Mail, Phone, MapPin, Save } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'

export function ProfilePage() {
  const { user, setUser } = useAuth()
  const { toast } = useToast()

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    college_name: user?.college_name || '',
    campus_location: user?.campus_location || '',
    student_id: user?.student_id || '',
    bio: user?.bio || '',
  })

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <h2 className="font-display text-2xl text-navy">Sign in to view your profile</h2>
        <Link to="/login" className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold">Login</Link>
      </div>
    )
  }

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      const res = await api.put('/users/profile', form)
      setUser(res.data.user)
      setEditing(false)
      toast('Profile updated!', 'success')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="bg-white rounded-3xl border border-surface-line shadow-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <img
          src={user.avatar_url || '/images/avatar-maya.png'}
          alt={user.full_name}
          className="w-20 h-20 rounded-full object-cover border-4 border-teal-soft"
        />
        <div className="flex-1">
          <div className="flex items-center flex-wrap gap-2">
            <h1 className="font-display text-2xl text-navy">{user.full_name}</h1>
            {user.is_verified_student ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                <BadgeCheck className="w-3.5 h-3.5" /> Verified Student
              </span>
            ) : (
              <Link to="/verification" className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold hover:underline">
                Verify Student ID →
              </Link>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {user.email}</span>
            {user.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {user.phone}</span>}
            <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {user.campus_location}</span>
          </div>
          {user.bio && <p className="text-sm text-ink-muted mt-3">{user.bio}</p>}
        </div>
        <button
          onClick={() => setEditing((v) => !v)}
          className="px-4 py-2 rounded-xl border border-surface-line text-sm font-semibold hover:border-navy"
        >
          {editing ? 'Cancel' : 'Edit Profile'}
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="bg-white rounded-3xl border border-surface-line shadow-card p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">College</label>
              <input value={form.college_name} onChange={(e) => setForm({ ...form, college_name: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Campus Location</label>
              <input value={form.campus_location} onChange={(e) => setForm({ ...form, campus_location: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Bio</label>
            <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="w-full rounded-xl border-surface-line text-sm" />
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-teal text-white text-sm font-semibold inline-flex items-center gap-2">
            <Save className="w-4 h-4" /> Save Changes
          </button>
        </form>
      )}
    </div>
  )
}
