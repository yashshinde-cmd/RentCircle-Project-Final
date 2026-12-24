import React, { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  BadgeCheck,
  PackageCheck,
  Package,
  Users,
  CalendarClock,
  Flag,
  Scale,
  BarChart3,
  ScrollText,
  Settings,
  LogOut,
  Home,
  Tag,
} from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { RentCircleLogo } from '../components/RentCircleLogo'
import { AnimatedCounter } from '../components/AnimatedCounter'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, formatMoney, timeAgo } from '../lib/api'

export function AdminPortalPage() {
  const { user, logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [tab, setTab] = useState('overview')
  const [dash, setDash] = useState(null)
  const [verifications, setVerifications] = useState([])
  const [products, setProducts] = useState([])
  const [users, setUsers] = useState([])
  const [bookings, setBookings] = useState([])
  const [complaints, setComplaints] = useState([])
  const [logs, setLogs] = useState([])
  const [categories, setCategories] = useState([])
  const [newCat, setNewCat] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [dRes, vRes, pRes, uRes, bRes, cRes, lRes, catRes] = await Promise.all([
        api.get('/dashboards/admin'),
        api.get('/admin/verifications'),
        api.get('/admin/products'),
        api.get('/admin/users'),
        api.get('/admin/bookings'),
        api.get('/admin/complaints'),
        api.get('/admin/logs'),
        api.get('/products/categories'),
      ])
      setDash(dRes.data)
      setVerifications(vRes.data.verifications || [])
      setProducts(pRes.data.products || [])
      setUsers(uRes.data.users || [])
      setBookings(bRes.data.bookings || [])
      setComplaints(cRes.data.complaints || [])
      setLogs(lRes.data.logs || [])
      setCategories(catRes.data.categories || [])
    } catch (err) {
      toast(err.message, 'error')
    }
  }, [toast])

  useEffect(() => {
    if (user?.role === 'admin') loadAll()
  }, [user, loadAll])

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-navy-dark flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl p-8 max-w-md text-center shadow-card-hover">
          <h2 className="font-display text-2xl text-navy">Administrator Access Required</h2>
          <p className="text-sm text-ink-muted mt-1">Sign in through the protected admin login portal.</p>
          <Link to="/admin/login" className="mt-5 inline-block px-6 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold">Admin Login</Link>
        </div>
      </div>
    )
  }

  const reviewVer = async (id, decision) => {
    const feedback = decision === 'approved' ? 'Student ID verified.' : window.prompt('Feedback note for student:', '') || ''
    try {
      await api.post(`/admin/verifications/${id}/review`, { decision, feedback })
      toast(`Verification marked ${decision}.`, 'success')
      loadAll()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const reviewProd = async (id, decision) => {
    const feedback = decision === 'approved' ? 'Approved and published.' : window.prompt('Feedback note for owner:', '') || ''
    try {
      await api.post(`/admin/products/${id}/review`, { decision, feedback })
      toast(`Product marked ${decision}.`, 'success')
      loadAll()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const toggleSuspend = async (u) => {
    try {
      await api.post(`/admin/users/${u.id}/suspend`, { suspend: !u.is_suspended, reason: 'Moderation review' })
      toast(u.is_suspended ? 'Account restored.' : 'Account suspended.', 'info')
      loadAll()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const resolveComplaint = async (id, status) => {
    try {
      await api.post(`/admin/complaints/${id}/resolve`, { status, admin_notes: `Marked ${status} by ${user.full_name}` })
      toast('Complaint updated.', 'success')
      loadAll()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const addCategory = async (e) => {
    e.preventDefault()
    if (!newCat.trim()) return
    try {
      await api.post('/admin/categories', { name: newCat.trim(), icon: 'Box' })
      setNewCat('')
      toast('Category added!', 'success')
      loadAll()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const stats = dash?.stats || {}

  const menu = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'verifications', label: 'Student Verification', icon: BadgeCheck },
    { id: 'approvals', label: 'Product Approval', icon: PackageCheck },
    { id: 'products', label: 'All Products', icon: Package },
    { id: 'users', label: 'All Users', icon: Users },
    { id: 'bookings', label: 'Rental Bookings', icon: CalendarClock },
    { id: 'complaints', label: 'Reports & Disputes', icon: Flag },
    { id: 'categories', label: 'Categories', icon: Tag },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'logs', label: 'Activity Logs', icon: ScrollText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  return (
    <div className="min-h-screen flex bg-surface">
      <aside className="hidden md:flex w-64 bg-navy text-slate-200 flex-col shrink-0 sticky top-0 h-screen">
        <div className="p-5 border-b border-white/10">
          <RentCircleLogo dark subtitle="Admin Portal" />
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {menu.map((m) => (
            <button
              key={m.id}
              onClick={() => setTab(m.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                tab === m.id ? 'bg-navy-light text-white border border-white/10' : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <m.icon className="w-4 h-4" />
              {m.label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10 space-y-1">
          <Link to="/" className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-slate-300 hover:bg-white/10">
            <Home className="w-4 h-4" /> Public Marketplace
          </Link>
          <button
            onClick={async () => {
              await logout()
              navigate('/')
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-rose-300 hover:bg-white/10"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 max-w-6xl mx-auto w-full min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl text-navy">Admin {menu.find((m) => m.id === tab)?.label}</h1>
            <p className="text-sm text-ink-muted">Real-time campus marketplace health, verifications, and moderation queues.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setTab('verifications')} className="px-4 py-2 rounded-xl bg-teal text-white text-xs font-semibold">
              Review {stats.pending_verifications || 0} Verifications
            </button>
            <button onClick={() => setTab('approvals')} className="px-4 py-2 rounded-xl bg-navy text-white text-xs font-semibold">
              Approve {stats.pending_approvals || 0} Products
            </button>
          </div>
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Students', value: stats.total_students, color: 'text-navy' },
                { label: 'Verified Students', value: stats.verified_students, color: 'text-teal' },
                { label: 'Pending Verifications', value: stats.pending_verifications, color: 'text-amber-600' },
                { label: 'Total Listings', value: stats.total_listings, color: 'text-navy' },
                { label: 'Pending Approvals', value: stats.pending_approvals, color: 'text-amber-600' },
                { label: 'Active Rentals', value: stats.active_rentals, color: 'text-teal' },
                { label: 'Completed Rentals', value: stats.completed_rentals, color: 'text-navy' },
                { label: 'Total Transactions', value: stats.total_transactions, prefix: '$', color: 'text-teal' },
              ].map((s, i) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="bg-white rounded-2xl border border-surface-line shadow-card p-5">
                  <div className="text-xs font-medium text-ink-muted">{s.label}</div>
                  <div className={`font-display text-3xl mt-1 ${s.color}`}>
                    <AnimatedCounter value={s.value} prefix={s.prefix || ''} />
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-display text-xl text-navy">Recent Admin Activity Logs</h2>
                <button onClick={() => setTab('analytics')} className="text-xs font-semibold text-teal hover:underline">View Analytics</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-ink-muted border-b border-surface-line">
                      <th className="py-2 pr-4">Time</th>
                      <th className="py-2 pr-4">Moderator</th>
                      <th className="py-2 pr-4">Action</th>
                      <th className="py-2">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-line/60">
                    {logs.slice(0, 6).map((l) => (
                      <tr key={l.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs text-ink-soft">{timeAgo(l.created_at)}</td>
                        <td className="py-2.5 pr-4 font-medium">{l.admin_name}</td>
                        <td className="py-2.5 pr-4">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold">{l.action}</span>
                        </td>
                        <td className="py-2.5 text-ink-muted">{l.target_label}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* STUDENT VERIFICATION */}
        {tab === 'verifications' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 space-y-3">
            {verifications.map((v) => (
              <div key={v.id} className="border border-surface-line rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <div className="font-semibold text-navy">{v.full_name} <span className="font-mono text-xs text-ink-soft">({v.student_id})</span></div>
                  <div className="text-xs text-ink-muted">{v.college_name} · {v.college_email} · Submitted {v.submitted_at?.slice(0, 10)}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize bg-surface-low">{v.status}</span>
                <div className="flex gap-2">
                  <button onClick={() => reviewVer(v.id, 'approved')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Approve</button>
                  <button onClick={() => reviewVer(v.id, 'info_requested')} className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-semibold">Request Info</button>
                  <button onClick={() => reviewVer(v.id, 'rejected')} className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-800 text-xs font-semibold">Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* PRODUCT APPROVAL */}
        {(tab === 'approvals' || tab === 'products') && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 space-y-3">
            {products
              .filter((p) => (tab === 'approvals' ? p.approval_status === 'pending' : true))
              .map((p) => (
                <div key={p.id} className="border border-surface-line rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <img src={p.primary_image} alt="" className="w-20 h-16 rounded-xl object-cover bg-surface-low" />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-navy truncate">{p.title}</div>
                    <div className="text-xs text-ink-muted">{p.owner_name} · {p.category_name} · {formatMoney(p.daily_price)}/day · {p.campus_location}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize bg-surface-low">{p.approval_status}</span>
                  <div className="flex gap-2">
                    <button onClick={() => reviewProd(p.id, 'approved')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Approve</button>
                    <button onClick={() => reviewProd(p.id, 'changes_requested')} className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-semibold">Request Changes</button>
                    <button onClick={() => reviewProd(p.id, 'rejected')} className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-800 text-xs font-semibold">Reject</button>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 space-y-3">
            {users.map((u) => (
              <div key={u.id} className="border border-surface-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-navy">{u.full_name} <span className="text-xs text-teal capitalize">({u.role})</span></div>
                  <div className="text-xs text-ink-muted">{u.email} · {u.college_name} · Verification: {u.verification_status}</div>
                </div>
                {u.role !== 'admin' && (
                  <button
                    onClick={() => toggleSuspend(u)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${u.is_suspended ? 'bg-emerald-600 text-white' : 'bg-rose-100 text-rose-800'}`}
                  >
                    {u.is_suspended ? 'Restore Account' : 'Suspend'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* BOOKINGS */}
        {tab === 'bookings' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-muted border-b border-surface-line">
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">Renter</th>
                  <th className="py-2 pr-4">Dates</th>
                  <th className="py-2 pr-4">Total</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-line/60">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{b.booking_code}</td>
                    <td className="py-2.5 pr-4 font-medium">{b.product_title}</td>
                    <td className="py-2.5 pr-4">{b.renter_name}</td>
                    <td className="py-2.5 pr-4 text-xs">{b.start_date} → {b.end_date}</td>
                    <td className="py-2.5 pr-4 font-semibold tabular-nums">{formatMoney(b.total_amount)}</td>
                    <td className="py-2.5 capitalize text-xs font-semibold">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* COMPLAINTS */}
        {tab === 'complaints' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 space-y-3">
            {complaints.map((c) => (
              <div key={c.id} className="border border-surface-line rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <div className="font-semibold text-navy">{c.reason} {c.product_title ? `· ${c.product_title}` : ''}</div>
                  <div className="text-xs text-ink-muted mt-0.5">By {c.reporter_name} — {c.description}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize bg-surface-low">{c.status}</span>
                <div className="flex gap-2">
                  <button onClick={() => resolveComplaint(c.id, 'resolved')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Resolve</button>
                  <button onClick={() => resolveComplaint(c.id, 'dismissed')} className="px-3 py-1.5 rounded-lg border border-surface-line text-xs font-semibold">Dismiss</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* CATEGORIES */}
        {tab === 'categories' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 space-y-4">
            <form onSubmit={addCategory} className="flex gap-2 max-w-md">
              <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category name..." className="flex-1 rounded-xl border-surface-line text-sm" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal text-white text-sm font-semibold">Add</button>
            </form>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {categories.map((c) => (
                <div key={c.id} className="bg-surface-low rounded-xl px-4 py-3 flex justify-between text-sm">
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-ink-soft">{c.product_count} items</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ANALYTICS */}
        {tab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6">
              <h3 className="font-display text-lg text-navy mb-4">Listings by Category</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dash?.category_breakdown || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E4EA" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0D9488" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6">
              <h3 className="font-display text-lg text-navy mb-4">Bookings by Status</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dash?.booking_breakdown || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E4EA" />
                    <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0F2744" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* LOGS */}
        {tab === 'logs' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 space-y-2">
            {logs.map((l) => (
              <div key={l.id} className="text-sm flex justify-between border-b border-surface-line/60 py-2">
                <span><strong>{l.admin_name}</strong> · <span className="text-teal font-semibold">{l.action}</span> · {l.target_label}</span>
                <span className="font-mono text-xs text-ink-soft">{timeAgo(l.created_at)}</span>
              </div>
            ))}
          </div>
        )}

        {tab === 'settings' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 text-sm text-ink-muted">
            <p>Platform Service Fee: <strong className="text-navy">5%</strong></p>
            <p className="mt-1">Total Platform Fee Revenue: <strong className="text-teal tabular-nums">{formatMoney(stats.platform_revenue)}</strong></p>
            <p className="mt-1">Payment Mode: <strong className="text-navy">Server-Side HMAC-SHA256 Verified Demo Gateway</strong></p>
          </div>
        )}
      </main>
    </div>
  )
}
