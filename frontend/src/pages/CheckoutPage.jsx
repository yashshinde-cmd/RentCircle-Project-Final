import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, CreditCard, Smartphone, Wallet, Info, Lock } from 'lucide-react'
import { api, formatMoney } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function CheckoutPage() {
  const { productId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { user, refreshCounts } = useAuth()
  const { toast } = useToast()

  const today = new Date().toISOString().split('T')[0]
  const defaultEnd = new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]

  const [product, setProduct] = useState(null)
  const [quote, setQuote] = useState(null)
  const [startDate, setStartDate] = useState(params.get('start') || today)
  const [endDate, setEndDate] = useState(params.get('end') || defaultEnd)
  const [renterName, setRenterName] = useState(user?.full_name || '')
  const [renterEmail, setRenterEmail] = useState(user?.email || '')
  const [renterPhone, setRenterPhone] = useState(user?.phone || '')
  const [pickupLocation, setPickupLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [method, setMethod] = useState('upi')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (user) {
      setRenterName((v) => v || user.full_name)
      setRenterEmail((v) => v || user.email)
      setRenterPhone((v) => v || user.phone || '')
    }
  }, [user])

  useEffect(() => {
    api.get(`/products/${productId}`).then((res) => {
      setProduct(res.data.product)
      setPickupLocation(res.data.product.campus_location)
    }).catch((err) => toast(err.message, 'error'))
  }, [productId, toast])

  useEffect(() => {
    if (!product || !startDate || !endDate) return
    api.post(`/products/${product.id}/check-availability`, { start_date: startDate, end_date: endDate })
      .then((res) => setQuote(res.data.quote))
      .catch(() => {})
  }, [product, startDate, endDate])

  const handleCheckout = async (e) => {
    e.preventDefault()
    if (!user) {
      toast('Please sign in first.', 'info')
      navigate('/login')
      return
    }
    setSubmitting(true)
    try {
      // Step 1: Atomic booking creation on backend
      const bRes = await api.post('/bookings', {
        product_id: Number(productId),
        start_date: startDate,
        end_date: endDate,
        renter_name: renterName,
        renter_email: renterEmail,
        renter_phone: renterPhone,
        pickup_location: pickupLocation,
        notes,
      })
      const booking = bRes.data.booking

      // Step 2: Server-side payment order creation (never trusts client price)
      const oRes = await api.post('/payments/create-order', {
        booking_id: booking.id,
        payment_method: method,
      })
      const checkout = oRes.data.checkout

      // Step 3: Server-side HMAC signature verification & capture
      await api.post('/payments/verify', {
        gateway_order_id: checkout.gateway_order_id,
        transaction_id: checkout.demo_transaction_id,
        signature: checkout.demo_signature,
      })

      await refreshCounts()
      toast('Demo booking & payment verified!', 'success')
      navigate(`/confirmation/${booking.booking_code}`)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (!product) {
    return <div className="max-w-market mx-auto px-6 py-12"><div className="h-96 rounded-3xl rc-skeleton" /></div>
  }

  return (
    <div className="max-w-market mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl text-navy">Rental Checkout</h1>
        <p className="text-sm text-ink-muted mt-1">Review your dates, pickup info, and complete your simulated booking.</p>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
        <span>
          <strong>Prototype / Demo Checkout:</strong> No real money is charged and no card numbers or CVVs are stored.
          Payment orders are created and HMAC-SHA256 verified securely on the Flask backend.
        </span>
      </div>

      <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Dates & Pickup */}
          <div className="bg-white rounded-3xl border border-surface-line shadow-card p-6 space-y-4">
            <h2 className="font-display text-xl text-navy">1. Rental Dates & Pickup</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Start Date</label>
                <input required type="date" min={today} value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-xl border-surface-line text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">End Date</label>
                <input required type="date" min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full rounded-xl border-surface-line text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Campus Pickup Location</label>
              <input required type="text" value={pickupLocation} onChange={(e) => setPickupLocation(e.target.value)} className="w-full rounded-xl border-surface-line text-sm" />
            </div>
          </div>

          {/* Renter Details */}
          <div className="bg-white rounded-3xl border border-surface-line shadow-card p-6 space-y-4">
            <h2 className="font-display text-xl text-navy">2. Renter Contact Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input required value={renterName} onChange={(e) => setRenterName(e.target.value)} className="w-full rounded-xl border-surface-line text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">College Email</label>
                <input required type="email" value={renterEmail} onChange={(e) => setRenterEmail(e.target.value)} className="w-full rounded-xl border-surface-line text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Mobile Number</label>
                <input type="tel" value={renterPhone} onChange={(e) => setRenterPhone(e.target.value)} placeholder="+1 617-555-0142" className="w-full rounded-xl border-surface-line text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Pickup Notes (Optional)</label>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g., After 2 PM lecture" className="w-full rounded-xl border-surface-line text-sm" />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-3xl border border-surface-line shadow-card p-6 space-y-4">
            <h2 className="font-display text-xl text-navy">3. Demo Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'upi', label: 'UPI (Simulated)', icon: Smartphone },
                { id: 'card', label: 'Debit / Credit', icon: CreditCard },
                { id: 'other', label: 'Campus Wallet', icon: Wallet },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMethod(opt.id)}
                  className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3 ${
                    method === opt.id ? 'border-teal bg-teal-soft/40' : 'border-surface-line hover:border-navy/40'
                  }`}
                >
                  <opt.icon className={`w-5 h-5 ${method === opt.id ? 'text-teal' : 'text-ink-muted'}`} />
                  <span className="text-sm font-semibold text-ink">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 lg:sticky lg:top-28">
          <div className="bg-white rounded-3xl border border-surface-line shadow-card p-6 space-y-5">
            <h2 className="font-display text-xl text-navy">Booking Summary</h2>
            <div className="flex items-center gap-4 pb-4 border-b border-surface-line">
              <img src={product.primary_image} alt={product.title} className="w-20 h-16 rounded-xl object-cover bg-surface-low" />
              <div className="min-w-0">
                <div className="font-semibold text-sm text-ink truncate">{product.title}</div>
                <div className="text-xs text-ink-muted">{product.owner_name} · {product.condition}</div>
                <div className="text-xs text-teal font-semibold mt-0.5 tabular-nums">{formatMoney(product.daily_price)}/day</div>
              </div>
            </div>

            {quote && (
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Duration</span>
                  <span className="font-semibold">{quote.duration_days} day{quote.duration_days === 1 ? '' : 's'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Rental subtotal</span>
                  <span className="font-semibold tabular-nums">{formatMoney(quote.rental_subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Platform service fee (5%)</span>
                  <span className="font-semibold tabular-nums">{formatMoney(quote.service_fee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal" /> Refundable deposit
                  </span>
                  <span className="font-semibold tabular-nums">{formatMoney(quote.security_deposit)}</span>
                </div>
                <div className="flex justify-between text-lg font-display text-navy pt-3 border-t border-surface-line">
                  <span>Total Due (Simulated)</span>
                  <span className="tabular-nums">{formatMoney(quote.total_amount)}</span>
                </div>
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              disabled={submitting}
              type="submit"
              className="w-full py-3.5 rounded-xl bg-teal-accent hover:bg-teal disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-card transition-colors"
            >
              <Lock className="w-4 h-4" />
              {submitting ? 'Verifying Payment...' : 'Confirm & Pay (Demo)'}
            </motion.button>
          </div>
        </div>
      </form>
    </div>
  )
}
