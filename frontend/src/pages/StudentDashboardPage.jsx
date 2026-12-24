import React, { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard,
  Package,
  CalendarClock,
  Inbox,
  PlusCircle,
  Heart,
  MessageSquare,
  Bell,
  User,
  Settings,
  LogOut,
  Home,
  Check,
  X,
  Star,
  Trash2,
} from 'lucide-react'
import { RentCircleLogo } from '../components/RentCircleLogo'
import { AnimatedCounter } from '../components/AnimatedCounter'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, formatMoney, timeAgo } from '../lib/api'

const STATUS_BADGE = {
  approved: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-teal-soft text-teal-dark',
  active: 'bg-emerald-100 text-emerald-800',
  return_requested: 'bg-indigo-100 text-indigo-800',
  completed: 'bg-slate-200 text-slate-800',
  rejected: 'bg-rose-100 text-rose-800',
  cancelled: 'bg-rose-100 text-rose-800',
  draft: 'bg-slate-100 text-slate-700',
  changes_requested: 'bg-amber-100 text-amber-800',
  suspended: 'bg-rose-100 text-rose-800',
}

export function StudentDashboardPage() {
  const { user, logout, refreshCounts } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'overview'

  const [data, setData] = useState(null)
  const [notifs, setNotifs] = useState([])
  const [reviewBooking, setReviewBooking] = useState(null)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })

  const load = useCallback(async () => {
    try {
      const [dRes, nRes] = await Promise.all([api.get('/dashboards/student'), api.get('/notifications')])
      setData(dRes.data)
      setNotifs(nRes.data.notifications || [])
      refreshCounts()
    } catch (err) {
      toast(err.message, 'error')
    }
  }, [refreshCounts, toast])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-6">
        <div className="bg-white rounded-3xl p-8 border border-surface-line shadow-card text-center max-w-md">
          <h2 className="font-display text-2xl text-navy">Sign in to access your dashboard</h2>
          <Link to="/login" className="mt-4 inline-block px-6 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold">Login</Link>
        </div>
      </div>
    )
  }

  const doAction = async (bookingId, action, reason = '') => {
    try {
      await api.post(`/bookings/${bookingId}/action`, { action, reason })
      toast(`Booking ${action.replace('_', ' ')} updated!`, 'success')
      load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const handleExtend = async (booking) => {
    const suggested = new Date(new Date(booking.end_date).getTime() + 86400000 * 2).toISOString().split('T')[0]
    const nextDate = window.prompt('Enter new end date (YYYY-MM-DD):', suggested)
    if (!nextDate) return
    try {
      await api.post(`/bookings/${booking.id}/extend`, { new_end_date: nextDate })
      toast('Extension request sent to owner!', 'success')
      load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const handleDeleteProduct = async (pid) => {
    if (!window.confirm('Delete this listing?')) return
    try {
      await api.delete(`/products/${pid}`)
      toast('Listing deleted.', 'info')
      load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const submitReview = async (e) => {
    e.preventDefault()
    try {
      await api.post('/reviews', { booking_id: reviewBooking.id, ...reviewForm })
      toast('Review submitted! Thanks for helping campus.', 'success')
      setReviewBooking(null)
      setReviewForm({ rating: 5, comment: '' })
      load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const markAllRead = async () => {
    await api.post('/notifications/read-all', {})
    load()
  }

  const setTab = (t) => setParams({ tab: t })
  const stats = data?.stats || {}

  const sidebarItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'listings', label: 'My Listings', icon: Package },
    { id: 'rentals', label: 'My Rentals', icon: CalendarClock },
    { id: 'requests', label: 'Rental Requests', icon: Inbox },
    { to: '/dashboard/add-product', label: 'Add Product', icon: PlusCircle },
    { to: '/wishlist', label: 'Wishlist', icon: Heart },
    { to: '/messages', label: 'Messages', icon: MessageSquare },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { to: '/profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  return (
    <div className="min-h-screen flex bg-surface">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 bg-navy text-slate-200 flex-col shrink-0 sticky top-0 h-screen">
        <div className="p-5 border-b border-white/10">
          <Link to="/">
            <RentCircleLogo dark subtitle={null} />
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {sidebarItems.map((item) =>
            item.to ? (
              <Link
                key={item.label}
                to={item.to}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <item.icon className="w-4 h-4 text-teal-container" />
                {item.label}
              </Link>
            ) : (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  tab === item.id ? 'bg-navy-light text-white shadow-sm border border-white/10' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            )
          )}
        </nav>
        <div className="p-3 border-t border-white/10 space-y-1">
          <Link to="/" className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-slate-300 hover:bg-white/10">
            <Home className="w-4 h-4" /> Marketplace Home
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

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 max-w-6xl mx-auto w-full min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl text-navy">Student Dashboard</h1>
            <p className="text-sm text-ink-muted">
              Welcome back, {user.full_name} · {user.is_verified_student ? 'Verified Student' : 'Verification pending'}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link to="/explore" className="px-4 py-2 rounded-xl border border-surface-line bg-white text-navy text-sm font-semibold hover:border-navy">
              Browse Rentals
            </Link>
            <Link to="/dashboard/add-product" className="px-4 py-2 rounded-xl bg-navy hover:bg-navy-light text-white text-sm font-semibold inline-flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4" /> List New Product
            </Link>
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <div className="flex md:hidden gap-2 overflow-x-auto pb-3 mb-4">
          {['overview', 'listings', 'rentals', 'requests', 'notifications'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap ${
                tab === t ? 'bg-navy text-white' : 'bg-white border border-surface-line text-ink'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Total Listings', value: stats.total_listings, color: 'text-navy' },
                { label: 'Active Rentals', value: stats.active_rentals, color: 'text-teal' },
                { label: 'Pending Requests', value: stats.pending_requests, color: 'text-amber-600' },
                { label: 'Completed Rentals', value: stats.completed_rentals, color: 'text-navy' },
                { label: 'Total Earnings', value: stats.total_earnings, prefix: '$', color: 'text-teal' },
              ].map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-white rounded-2xl border border-surface-line shadow-card p-5"
                >
                  <div className="text-xs font-medium text-ink-muted">{s.label}</div>
                  <div className={`font-display text-3xl mt-1 ${s.color}`}>
                    <AnimatedCounter value={s.value} prefix={s.prefix || ''} />
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Active Rentals Table */}
            <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-display text-xl text-navy">My Active Rentals & Booking Tracking</h2>
                <button onClick={() => setTab('rentals')} className="text-xs font-semibold text-teal hover:underline">
                  View all
                </button>
              </div>
              {data?.my_rentals?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-ink-muted border-b border-surface-line">
                        <th className="py-2.5 pr-4">Booking ID</th>
                        <th className="py-2.5 pr-4">Product</th>
                        <th className="py-2.5 pr-4">Dates</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-line/60">
                      {data.my_rentals.slice(0, 5).map((b) => (
                        <tr key={b.id}>
                          <td className="py-3 pr-4 font-mono text-xs text-ink-muted">{b.booking_code}</td>
                          <td className="py-3 pr-4 font-semibold text-ink">{b.product_title}</td>
                          <td className="py-3 pr-4 text-xs text-ink-muted whitespace-nowrap">{b.start_date} → {b.end_date}</td>
                          <td className="py-3 pr-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[b.status] || 'bg-slate-100'}`}>
                              {b.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3 text-right space-x-2 whitespace-nowrap">
                            {['confirmed', 'active'].includes(b.status) && (
                              <>
                                <button onClick={() => handleExtend(b)} className="text-xs font-semibold text-teal hover:underline">Extend</button>
                                <button onClick={() => doAction(b.id, 'request_return')} className="text-xs font-semibold text-navy hover:underline">Request Return</button>
                              </>
                            )}
                            {b.status === 'completed' && !b.has_reviewed && (
                              <button onClick={() => setReviewBooking(b)} className="text-xs font-semibold text-amber-600 hover:underline">Leave Review</button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-ink-muted">No rentals yet. Explore campus gear to get started!</p>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Incoming Requests */}
              <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6">
                <h2 className="font-display text-xl text-navy mb-4">Incoming Rental Requests</h2>
                {data?.incoming_requests?.length ? (
                  <div className="space-y-3">
                    {data.incoming_requests.slice(0, 4).map((b) => (
                      <div key={b.id} className="bg-surface-low rounded-xl p-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-ink truncate">{b.renter_name} · {b.product_title}</div>
                          <div className="text-xs text-ink-muted tabular-nums">{b.start_date} → {b.end_date} · {formatMoney(b.rental_subtotal)}</div>
                        </div>
                        {b.status === 'pending' ? (
                          <div className="flex gap-1.5 shrink-0">
                            <button onClick={() => doAction(b.id, 'accept')} className="px-3 py-1 rounded-lg bg-teal text-white text-xs font-semibold">Accept</button>
                            <button onClick={() => doAction(b.id, 'reject')} className="px-3 py-1 rounded-lg border border-surface-line bg-white text-xs font-semibold">Decline</button>
                          </div>
                        ) : (
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[b.status]}`}>
                            {b.status.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">No incoming requests yet.</p>
                )}
              </div>

              {/* My Listings preview */}
              <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="font-display text-xl text-navy">My Product Listings</h2>
                  <Link to="/dashboard/add-product" className="text-xs font-semibold text-teal hover:underline">+ Add New</Link>
                </div>
                {data?.my_listings?.length ? (
                  <div className="space-y-3">
                    {data.my_listings.slice(0, 4).map((p) => (
                      <div key={p.id} className="bg-surface-low rounded-xl p-3 flex items-center gap-3">
                        <img src={p.primary_image} alt="" className="w-12 h-10 rounded-lg object-cover bg-white" />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-sm text-ink truncate">{p.title}</div>
                          <div className="text-xs text-ink-muted tabular-nums">{formatMoney(p.daily_price)}/day · {p.approval_status}</div>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${STATUS_BADGE[p.approval_status]}`}>
                          {p.approval_status.replace('_', ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">You haven't listed any products yet.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MY LISTINGS */}
        {tab === 'listings' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-display text-xl text-navy">My Listings ({data?.my_listings?.length || 0})</h2>
              <Link to="/dashboard/add-product" className="px-4 py-2 rounded-xl bg-teal text-white text-xs font-semibold">+ Add Product</Link>
            </div>
            <div className="space-y-3">
              {(data?.my_listings || []).map((p) => (
                <div key={p.id} className="border border-surface-line rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <img src={p.primary_image} alt="" className="w-20 h-16 rounded-xl object-cover bg-surface-low" />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-navy truncate">{p.title}</div>
                    <div className="text-xs text-ink-muted mt-0.5 tabular-nums">{formatMoney(p.daily_price)}/day · {p.campus_location}</div>
                    {p.admin_feedback && <div className="text-xs text-amber-700 mt-1">Admin note: {p.admin_feedback}</div>}
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize self-start sm:self-center ${STATUS_BADGE[p.approval_status]}`}>
                    {p.approval_status.replace('_', ' ')}
                  </span>
                  <div className="flex gap-2">
                    <Link to={`/products/${p.id}`} className="px-3 py-1.5 rounded-lg border border-surface-line text-xs font-semibold">View</Link>
                    <button onClick={() => handleDeleteProduct(p.id)} className="p-1.5 rounded-lg border border-surface-line text-rose-600 hover:bg-rose-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MY RENTALS */}
        {tab === 'rentals' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 space-y-3">
            <h2 className="font-display text-xl text-navy mb-2">My Rentals & History</h2>
            {(data?.my_rentals || []).map((b) => (
              <div key={b.id} className="border border-surface-line rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <img src={b.product_image} alt="" className="w-20 h-16 rounded-xl object-cover bg-surface-low" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-navy">{b.product_title}</span>
                    <span className="font-mono text-xs text-ink-soft">{b.booking_code}</span>
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">{b.start_date} → {b.end_date} · Total: {formatMoney(b.total_amount)}</div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[b.status]}`}>{b.status.replace('_', ' ')}</span>
                <div className="flex gap-2">
                  {['pending', 'confirmed', 'active'].includes(b.status) && (
                    <button onClick={() => doAction(b.id, 'cancel')} className="px-3 py-1 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold">Cancel</button>
                  )}
                  {['confirmed', 'active'].includes(b.status) && (
                    <button onClick={() => doAction(b.id, 'request_return')} className="px-3 py-1 rounded-lg bg-navy text-white text-xs font-semibold">Return</button>
                  )}
                  {b.status === 'completed' && !b.has_reviewed && (
                    <button onClick={() => setReviewBooking(b)} className="px-3 py-1 rounded-lg bg-amber-500 text-white text-xs font-semibold">Review</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* INCOMING REQUESTS */}
        {tab === 'requests' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 space-y-3">
            <h2 className="font-display text-xl text-navy mb-2">Incoming Rental Requests</h2>
            {(data?.incoming_requests || []).map((b) => (
              <div key={b.id} className="border border-surface-line rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <div className="font-semibold text-navy">{b.renter_name} → {b.product_title}</div>
                  <div className="text-xs text-ink-muted">{b.start_date} → {b.end_date} · Earnings: {formatMoney(b.rental_subtotal)}</div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[b.status]}`}>{b.status.replace('_', ' ')}</span>
                <div className="flex gap-2">
                  {b.status === 'pending' && (
                    <>
                      <button onClick={() => doAction(b.id, 'accept')} className="px-3 py-1.5 rounded-lg bg-teal text-white text-xs font-semibold inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Accept</button>
                      <button onClick={() => doAction(b.id, 'reject')} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold inline-flex items-center gap-1"><X className="w-3.5 h-3.5" /> Decline</button>
                    </>
                  )}
                  {b.status === 'confirmed' && (
                    <button onClick={() => doAction(b.id, 'start')} className="px-3 py-1.5 rounded-lg bg-navy text-white text-xs font-semibold">Mark Handed Over</button>
                  )}
                  {['confirmed', 'active', 'return_requested'].includes(b.status) && (
                    <button onClick={() => doAction(b.id, 'complete')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Complete Rental</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* NOTIFICATIONS */}
        {tab === 'notifications' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-display text-xl text-navy">Notification Center</h2>
              <button onClick={markAllRead} className="text-xs font-semibold text-teal hover:underline">Mark all read</button>
            </div>
            <div className="space-y-2.5">
              {notifs.map((n) => (
                <div key={n.id} className={`rounded-xl p-4 border ${n.is_read ? 'bg-white border-surface-line' : 'bg-teal-soft/30 border-teal-accent/30'}`}>
                  <div className="flex justify-between">
                    <span className="font-semibold text-sm text-navy">{n.title}</span>
                    <span className="text-[11px] text-ink-soft">{timeAgo(n.created_at)}</span>
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab === 'settings' && (
          <div className="bg-white rounded-2xl border border-surface-line shadow-card p-6 space-y-4">
            <h2 className="font-display text-xl text-navy">Account & Security Settings</h2>
            <div className="text-sm text-ink-muted space-y-2">
              <p>Email: <strong className="text-ink">{user.email}</strong></p>
              <p>Verification Status: <strong className="text-teal capitalize">{user.verification_status}</strong></p>
            </div>
            <div className="flex gap-3">
              <Link to="/profile" className="px-4 py-2 rounded-xl bg-navy text-white text-sm font-semibold">Edit Profile</Link>
              <Link to="/verification" className="px-4 py-2 rounded-xl bg-teal-soft text-teal-dark text-sm font-semibold">Manage Verification</Link>
            </div>
          </div>
        )}
      </main>

      {/* Review Modal */}
      <AnimatePresence>
        {reviewBooking && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4" onClick={() => setReviewBooking(null)}>
            <motion.form initial={{ scale: 0.94 }} animate={{ scale: 1 }} exit={{ scale: 0.94 }} onClick={(e) => e.stopPropagation()} onSubmit={submitReview} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-card-hover">
              <h3 className="font-display text-xl text-navy">Review {reviewBooking.product_title}</h3>
              <div className="flex gap-2 justify-center">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} onClick={() => setReviewForm({ ...reviewForm, rating: n })}>
                    <Star className={`w-7 h-7 ${n <= reviewForm.rating ? 'fill-amber-400 text-amber-400' : 'text-surface-high'}`} />
                  </button>
                ))}
              </div>
              <textarea
                required
                rows={3}
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                placeholder="Share how the item performed and pickup experience..."
                className="w-full rounded-xl border-surface-line text-sm"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-teal text-white text-sm font-semibold">Submit Review</button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
