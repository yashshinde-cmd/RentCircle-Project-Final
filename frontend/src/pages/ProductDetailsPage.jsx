import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BadgeCheck,
  Star,
  MapPin,
  ShieldCheck,
  Heart,
  Scale,
  MessageSquare,
  Share2,
  Flag,
  Calendar,
  ArrowRight,
  X,
} from 'lucide-react'
import { api, formatMoney, timeAgo } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useCompare } from '../context/CompareContext'

export function ProductDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, wishlistIds, toggleWishlist } = useAuth()
  const { toast } = useToast()
  const { toggleCompare } = useCompare()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeImg, setActiveImg] = useState(0)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportForm, setReportForm] = useState({ reason: 'Misleading details', description: '' })

  const todayStr = new Date().toISOString().split('T')[0]
  const tomorrow = new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]
  const [startDate, setStartDate] = useState(todayStr)
  const [endDate, setEndDate] = useState(tomorrow)
  const [quote, setQuote] = useState(null)
  const [availStatus, setAvailStatus] = useState({ available: true, reason: null })

  useEffect(() => {
    setLoading(true)
    api
      .get(`/products/${id}`)
      .then((res) => {
        const p = res.data.product
        setProduct(p)
        setActiveImg(0)
        // Persist in Recently Viewed
        try {
          const prev = JSON.parse(localStorage.getItem('rc_recently_viewed') || '[]')
          const next = [
            { id: p.id, title: p.title, daily_price: p.daily_price, primary_image: p.primary_image },
            ...prev.filter((i) => i.id !== p.id),
          ].slice(0, 6)
          localStorage.setItem('rc_recently_viewed', JSON.stringify(next))
        } catch {
          // ignore
        }
      })
      .catch((err) => {
        toast(err.message, 'error')
      })
      .finally(() => setLoading(false))
  }, [id, toast])

  useEffect(() => {
    if (!product || !startDate || !endDate) return
    api
      .post(`/products/${product.id}/check-availability`, { start_date: startDate, end_date: endDate })
      .then((res) => {
        setAvailStatus({ available: res.data.available, reason: res.data.reason })
        setQuote(res.data.quote)
      })
      .catch(() => {})
  }, [product, startDate, endDate])

  if (loading) {
    return (
      <div className="max-w-market mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 h-96 rounded-3xl rc-skeleton" />
        <div className="lg:col-span-5 h-96 rounded-3xl rc-skeleton" />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="max-w-market mx-auto px-6 py-20 text-center">
        <h2 className="font-display text-2xl text-navy">Product not found</h2>
        <Link to="/explore" className="mt-4 inline-block px-5 py-2 rounded-xl bg-navy text-white text-sm font-semibold">
          Back to Explore
        </Link>
      </div>
    )
  }

  const images = product.images?.length ? product.images : [{ image_url: '/images/macbook-pro-14.png' }]
  const isWishlisted = wishlistIds.includes(product.id)

  const handleRentNow = () => {
    if (!user) {
      toast('Please sign in to rent this item.', 'info')
      navigate('/login')
      return
    }
    navigate(`/checkout/${product.id}?start=${startDate}&end=${endDate}`)
  }

  const handleContactOwner = async () => {
    if (!user) {
      toast('Sign in to message the owner.', 'info')
      navigate('/login')
      return
    }
    try {
      const res = await api.post('/users/messages', {
        receiver_id: product.owner_id,
        product_id: product.id,
        body: `Hi ${product.owner_name}! I'm interested in renting "${product.title}" from ${startDate} to ${endDate}.`,
      })
      navigate(`/messages?key=${res.data.conversation_key}`)
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const handleReport = async (e) => {
    e.preventDefault()
    if (!user) {
      toast('Please sign in to submit a report.', 'info')
      return
    }
    try {
      await api.post(`/products/${product.id}/report`, reportForm)
      toast('Report submitted to campus moderators.', 'success')
      setReportOpen(false)
      setReportForm({ reason: 'Misleading details', description: '' })
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href)
    toast('Listing link copied to clipboard!', 'success')
  }

  return (
    <div className="max-w-market mx-auto px-4 sm:px-6 py-8">
      <div className="text-xs text-ink-muted mb-4 flex items-center gap-2">
        <Link to="/" className="hover:text-teal">Home</Link> /
        <Link to={`/explore?category=${product.category_slug}`} className="hover:text-teal">{product.category_name}</Link> /
        <span className="text-ink font-medium truncate">{product.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Image Gallery + Description + Reviews */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl border border-surface-line shadow-card overflow-hidden p-4">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-surface-low">
              <motion.img
                key={activeImg}
                initial={{ opacity: 0.4, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                src={images[activeImg]?.image_url}
                alt={product.title}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-teal text-white text-xs font-semibold">
                {product.condition}
              </span>
            </div>
            {images.length > 1 && (
              <div className="flex gap-3 mt-3 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    className={`w-20 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      i === activeImg ? 'border-teal scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-surface-line shadow-card p-6 space-y-5">
            <div>
              <h2 className="font-display text-xl text-navy mb-2">About This Item</h2>
              <p className="text-sm text-ink-muted leading-relaxed">{product.description}</p>
            </div>

            {product.specifications && Object.keys(product.specifications).length > 0 && (
              <div className="pt-4 border-t border-surface-line">
                <h3 className="font-semibold text-sm text-navy mb-3">Specifications</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(product.specifications).map(([k, v]) => (
                    <div key={k} className="bg-surface-low rounded-xl px-4 py-2.5 flex justify-between text-sm">
                      <span className="text-ink-muted">{k}</span>
                      <span className="font-semibold text-ink">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-surface-line">
              <h3 className="font-semibold text-sm text-navy mb-2">Pickup Location & Instructions</h3>
              <p className="text-sm text-ink-muted flex items-start gap-2">
                <MapPin className="w-4 h-4 text-teal shrink-0 mt-0.5" />
                <span>
                  <strong className="text-ink">{product.campus_location}</strong> ({product.college_name})
                  {product.pickup_instructions ? ` — ${product.pickup_instructions}` : ''}
                </span>
              </p>
            </div>
          </div>

          {/* Reviews */}
          <div className="bg-white rounded-3xl border border-surface-line shadow-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl text-navy">Student Reviews ({product.reviews?.length || 0})</h2>
              <span className="inline-flex items-center gap-1 font-semibold text-sm">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {product.rating_avg?.toFixed(1) || 'New'}
              </span>
            </div>
            {product.reviews?.length ? (
              <div className="space-y-4">
                {product.reviews.map((r) => (
                  <div key={r.id} className="border-b last:border-b-0 border-surface-line pb-4 last:pb-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-semibold text-sm text-ink">{r.reviewer_name}</div>
                      <div className="text-xs text-ink-soft">{timeAgo(r.created_at)}</div>
                    </div>
                    <div className="flex gap-0.5 mb-1.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-surface-high'}`} />
                      ))}
                    </div>
                    <p className="text-sm text-ink-muted">{r.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-muted">No reviews yet. Be the first to rent and share feedback!</p>
            )}
          </div>
        </div>

        {/* Right: Booking Card & Owner */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-28">
          <div className="bg-white rounded-3xl border border-surface-line shadow-card p-6">
            <h1 className="font-display text-2xl sm:text-3xl text-navy leading-tight">{product.title}</h1>
            <div className="flex items-center flex-wrap gap-2 mt-2 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {product.rating_avg?.toFixed(1) || 'New'} ({product.rating_count})
              </span>
              <span>·</span>
              <span>{product.campus_location}</span>
            </div>

            <div className="mt-5 flex items-baseline gap-3">
              <span className="font-display text-4xl text-navy tabular-nums">{formatMoney(product.daily_price)}</span>
              <span className="text-sm text-ink-muted">/day</span>
              {product.weekly_price && (
                <span className="px-2.5 py-1 rounded-full bg-teal-soft text-teal-dark text-xs font-semibold tabular-nums">
                  {formatMoney(product.weekly_price)}/week
                </span>
              )}
            </div>
            <p className="text-xs text-ink-muted mt-1 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-teal" />
              Refundable security deposit: <strong className="text-ink tabular-nums">{formatMoney(product.security_deposit)}</strong>
            </p>

            {/* Availability / Date Picker */}
            <div className="mt-5 p-4 rounded-2xl bg-surface-low space-y-3">
              <div className="text-xs font-semibold text-navy flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-teal" /> Select Rental Dates
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-ink-muted mb-1">Start Date</label>
                  <input
                    type="date"
                    min={todayStr}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border-surface-line text-xs focus:border-teal focus:ring-teal"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-ink-muted mb-1">End Date</label>
                  <input
                    type="date"
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border-surface-line text-xs focus:border-teal focus:ring-teal"
                  />
                </div>
              </div>
              {!availStatus.available && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {availStatus.reason}
                </div>
              )}
              {quote && availStatus.available && (
                <div className="text-xs space-y-1.5 pt-2 border-t border-surface-line">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Rental ({quote.duration_days} day{quote.duration_days === 1 ? '' : 's'})</span>
                    <span className="font-semibold tabular-nums">{formatMoney(quote.rental_subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Campus service fee (5%)</span>
                    <span className="font-semibold tabular-nums">{formatMoney(quote.service_fee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Refundable deposit</span>
                    <span className="font-semibold tabular-nums">{formatMoney(quote.security_deposit)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-navy pt-1.5 border-t border-surface-line">
                    <span>Total Due</span>
                    <span className="tabular-nums">{formatMoney(quote.total_amount)}</span>
                  </div>
                </div>
              )}
            </div>

            {product.booked_ranges?.length > 0 && (
              <div className="mt-3 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                <strong>Unavailable dates:</strong>{' '}
                {product.booked_ranges.map((r, i) => `${r.start_date} → ${r.end_date}`).join(', ')}
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              disabled={!availStatus.available}
              onClick={handleRentNow}
              className="w-full mt-5 py-3 rounded-xl bg-teal-accent hover:bg-teal disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-card transition-colors"
            >
              Rent Now <ArrowRight className="w-4 h-4" />
            </motion.button>

            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                onClick={async () => {
                  const res = await toggleWishlist(product.id)
                  if (res.requiresAuth) toast('Sign in to use wishlist.', 'info')
                  else toast(res.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist', 'success')
                }}
                className="py-2 rounded-xl border border-surface-line hover:border-navy text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
                {isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}
              </button>
              <button
                onClick={() => {
                  toggleCompare(product)
                  toast('Updated comparison tray.', 'info')
                }}
                className="py-2 rounded-xl border border-surface-line hover:border-navy text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Scale className="w-3.5 h-3.5" /> Compare
              </button>
              <button
                onClick={handleContactOwner}
                className="py-2 rounded-xl border border-surface-line hover:border-navy text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Contact Owner
              </button>
              <button
                onClick={handleShare}
                className="py-2 rounded-xl border border-surface-line hover:border-navy text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
            </div>
            <button
              onClick={() => setReportOpen(true)}
              className="mt-3 w-full text-center text-xs text-ink-soft hover:text-rose-600 inline-flex items-center justify-center gap-1"
            >
              <Flag className="w-3 h-3" /> Report Listing
            </button>
          </div>

          {/* Owner Card */}
          <div className="bg-white rounded-3xl border border-surface-line shadow-card p-5 flex items-center gap-4">
            <img
              src={product.owner_avatar || '/images/avatar-maya.png'}
              alt={product.owner_name}
              className="w-14 h-14 rounded-full object-cover bg-surface-low border-2 border-teal-soft"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-navy truncate">{product.owner_name}</span>
                {product.owner_verified && <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />}
              </div>
              <div className="text-xs text-ink-muted">{product.college_name}</div>
              <div className="text-xs font-medium text-ink mt-1 inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {product.owner_rating?.toFixed(1) || 'New'} rating ({product.owner_rating_count} reviews)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      <AnimatePresence>
        {reportOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4"
            onClick={() => setReportOpen(false)}
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleReport}
              className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-card-hover"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl text-navy">Report Listing</h3>
                <button type="button" onClick={() => setReportOpen(false)}><X className="w-5 h-5" /></button>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Reason</label>
                <select
                  value={reportForm.reason}
                  onChange={(e) => setReportForm({ ...reportForm, reason: e.target.value })}
                  className="w-full rounded-xl border-surface-line text-sm"
                >
                  <option>Misleading details</option>
                  <option>Suspicious pricing or scam</option>
                  <option>Prohibited item</option>
                  <option>Duplicate listing</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Details</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={reportForm.description}
                  onChange={(e) => setReportForm({ ...reportForm, description: e.target.value })}
                  placeholder="Describe the issue clearly for our campus moderation team..."
                  className="w-full rounded-xl border-surface-line text-sm"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold">
                Submit Report
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
