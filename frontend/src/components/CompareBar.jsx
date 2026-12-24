import React from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Scale, X, BadgeCheck, Star } from 'lucide-react'
import { useCompare } from '../context/CompareContext'
import { formatMoney } from '../lib/api'

export function CompareBar() {
  const { items, removeCompare, clearCompare, modalOpen, setModalOpen } = useCompare()

  return (
    <>
      <AnimatePresence>
        {items.length > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-navy text-white rounded-2xl shadow-card-hover px-4 py-3 flex items-center gap-4 border border-white/15 max-w-[95vw]"
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Scale className="w-4 h-4 text-teal-container" />
              <span>Compare ({items.length}/3)</span>
            </div>
            <div className="flex items-center gap-2">
              {items.map((p) => (
                <div key={p.id} className="relative w-10 h-10 rounded-lg overflow-hidden border border-white/20 bg-white">
                  <img src={p.primary_image} alt={p.title} className="w-full h-full object-cover" />
                  <button
                    onClick={() => removeCompare(p.id)}
                    className="absolute -top-0.5 -right-0.5 bg-navy text-white rounded-full p-0.5"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() => setModalOpen(true)}
              className="px-3.5 py-1.5 rounded-lg bg-teal-accent hover:bg-teal text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Compare Now
            </button>
            <button onClick={clearCompare} className="text-xs text-slate-300 hover:text-white">
              Clear
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-card-hover max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-2xl text-navy flex items-center gap-2">
                  <Scale className="w-5 h-5 text-teal" /> Product Comparison
                </h2>
                <button onClick={() => setModalOpen(false)} className="p-2 rounded-full hover:bg-surface-low">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className={`grid gap-4 grid-cols-1 ${items.length === 1 ? 'md:grid-cols-1' : items.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
                {items.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-surface-line p-4 flex flex-col gap-3">
                    <img src={p.primary_image} alt={p.title} className="w-full aspect-[4/3] object-cover rounded-xl bg-surface-low" />
                    <div className="font-semibold text-navy">{p.title}</div>
                    <div className="text-sm space-y-2 border-t border-surface-line pt-3">
                      <div className="flex justify-between"><span className="text-ink-muted">Daily</span><span className="font-bold text-navy tabular-nums">{formatMoney(p.daily_price)}/day</span></div>
                      <div className="flex justify-between"><span className="text-ink-muted">Weekly</span><span className="font-semibold tabular-nums">{p.weekly_price ? `${formatMoney(p.weekly_price)}/wk` : '—'}</span></div>
                      <div className="flex justify-between"><span className="text-ink-muted">Deposit</span><span className="font-semibold tabular-nums">{formatMoney(p.security_deposit)}</span></div>
                      <div className="flex justify-between"><span className="text-ink-muted">Condition</span><span className="font-medium">{p.condition}</span></div>
                      <div className="flex justify-between"><span className="text-ink-muted">Campus</span><span className="font-medium truncate max-w-[140px]">{p.campus_location}</span></div>
                      <div className="flex justify-between"><span className="text-ink-muted">Owner</span><span className="inline-flex items-center gap-1 font-medium">{p.owner_verified && <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />}{p.owner_name}</span></div>
                      <div className="flex justify-between"><span className="text-ink-muted">Rating</span><span className="inline-flex items-center gap-1 font-semibold"><Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />{p.rating_avg?.toFixed(1) || 'New'}</span></div>
                    </div>
                    <Link
                      to={`/products/${p.id}`}
                      onClick={() => setModalOpen(false)}
                      className="mt-auto text-center py-2 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy-light transition-colors"
                    >
                      View Details
                    </Link>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
