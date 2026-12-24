import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Calendar, MapPin, User, MessageSquare, Home, LayoutDashboard } from 'lucide-react'
import { api, formatMoney } from '../lib/api'
import { useToast } from '../context/ToastContext'

export function ConfirmationPage() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [booking, setBooking] = useState(null)

  useEffect(() => {
    api.get(`/bookings/${bookingId}`)
      .then((res) => setBooking(res.data.booking))
      .catch((err) => toast(err.message, 'error'))
  }, [bookingId, toast])

  if (!booking) {
    return <div className="max-w-2xl mx-auto px-6 py-16"><div className="h-80 rounded-3xl rc-skeleton" /></div>
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="bg-white rounded-3xl border border-surface-line shadow-card-hover p-8 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.12 }}
          className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4"
        >
          <CheckCircle2 className="w-9 h-9" />
        </motion.div>
        <h1 className="font-display text-3xl text-navy">Booking Confirmed!</h1>
        <p className="text-sm text-ink-muted mt-1">
          Your simulated payment was verified securely on our server.
        </p>

        <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-low font-mono text-sm font-semibold text-navy">
          Booking ID: {booking.booking_code}
        </div>

        <div className="mt-6 text-left bg-surface-low rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-surface-line">
            <img src={booking.product_image} alt={booking.product_title} className="w-20 h-16 rounded-xl object-cover bg-white" />
            <div>
              <div className="font-semibold text-navy">{booking.product_title}</div>
              <div className="text-xs text-ink-muted flex items-center gap-1 mt-0.5">
                <User className="w-3.5 h-3.5" /> Owner: {booking.owner_name}
              </div>
            </div>
            <span className="ml-auto px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold capitalize">
              {booking.status}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-start gap-2">
              <Calendar className="w-4 h-4 text-teal mt-0.5" />
              <div>
                <div className="text-xs text-ink-muted">Rental Dates</div>
                <div className="font-semibold">{booking.start_date} → {booking.end_date}</div>
                <div className="text-xs text-ink-soft">{booking.duration_days} days</div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-teal mt-0.5" />
              <div>
                <div className="text-xs text-ink-muted">Pickup Location</div>
                <div className="font-semibold">{booking.pickup_location}</div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-surface-line text-sm space-y-1">
            <div className="flex justify-between"><span className="text-ink-muted">Rental Subtotal</span><span className="tabular-nums font-medium">{formatMoney(booking.rental_subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink-muted">Service Fee</span><span className="tabular-nums font-medium">{formatMoney(booking.service_fee)}</span></div>
            <div className="flex justify-between"><span className="text-ink-muted">Security Deposit</span><span className="tabular-nums font-medium">{formatMoney(booking.security_deposit)}</span></div>
            <div className="flex justify-between font-bold text-navy pt-2 border-t border-surface-line">
              <span>Total Paid (Demo)</span>
              <span className="tabular-nums">{formatMoney(booking.total_amount)}</span>
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/dashboard?tab=rentals" className="px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-navy-light transition-colors">
            <LayoutDashboard className="w-4 h-4" /> View My Rentals
          </Link>
          <button
            onClick={() => navigate('/messages')}
            className="px-5 py-2.5 rounded-xl border border-surface-line text-navy text-sm font-semibold inline-flex items-center gap-2 hover:border-navy transition-colors"
          >
            <MessageSquare className="w-4 h-4" /> Contact Owner
          </button>
          <Link to="/" className="px-5 py-2.5 rounded-xl bg-teal-soft text-teal-dark text-sm font-semibold inline-flex items-center gap-2 hover:bg-teal-container transition-colors">
            <Home className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
