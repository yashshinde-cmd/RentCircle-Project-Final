import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, BadgeCheck, Star, Scale } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useCompare } from '../context/CompareContext'
import { formatMoney } from '../lib/api'

export function ProductCard({ product, index = 0, showCompare = false, badgeText = null, viewMode = 'grid' }) {
  const { wishlistIds, toggleWishlist } = useAuth()
  const { toast } = useToast()
  const { items: compareItems, toggleCompare } = useCompare()

  const isWishlisted = wishlistIds.includes(product.id)
  const isCompared = compareItems.some((i) => i.id === product.id)

  const handleWish = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      const res = await toggleWishlist(product.id)
      if (res.requiresAuth) {
        toast('Please sign in to save items to your wishlist.', 'info')
        return
      }
      toast(res.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist', 'success')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const handleCompare = (e) => {
    e.preventDefault()
    e.stopPropagation()
    toggleCompare(product)
    toast(isCompared ? 'Removed from compare' : 'Added to comparison tray', 'info')
  }

  if (viewMode === 'list') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.25) }}
        className="group bg-white rounded-2xl border border-surface-line shadow-card hover:shadow-card-hover transition-all duration-200 p-4 flex flex-col sm:flex-row gap-4"
      >
        <Link to={`/products/${product.id}`} className="w-full sm:w-48 h-36 rounded-xl overflow-hidden bg-surface-low shrink-0 relative">
          <img
            src={product.primary_image || '/images/macbook-pro-14.png'}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <span className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[11px] font-semibold ${product.is_available ? 'bg-teal text-white' : 'bg-amber-600 text-white'}`}>
            {product.is_available ? 'Available' : 'Rented'}
          </span>
        </Link>
        <div className="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-start justify-between gap-2">
              <Link to={`/products/${product.id}`} className="font-semibold text-base text-ink hover:text-teal transition-colors truncate">
                {product.title}
              </Link>
              <button onClick={handleWish} aria-label="Toggle wishlist" className="p-1.5 rounded-full hover:bg-surface-low transition-colors">
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-ink-soft'}`} />
              </button>
            </div>
            <div className="flex items-center flex-wrap gap-2 mt-1 text-xs text-ink-muted">
              {product.owner_verified && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                  <BadgeCheck className="w-3.5 h-3.5" /> Verified Student
                </span>
              )}
              <span>{product.owner_name}</span>
              <span>·</span>
              <span>{product.campus_location}</span>
              <span>·</span>
              <span>{product.condition}</span>
              <span className="inline-flex items-center gap-0.5 text-ink font-medium ml-auto">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {product.rating_avg ? product.rating_avg.toFixed(1) : 'New'}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-surface-line/70">
            <div>
              <span className="font-display text-xl text-navy tabular-nums">{formatMoney(product.daily_price)}</span>
              <span className="text-xs text-ink-soft">/day</span>
              {product.weekly_price && (
                <span className="ml-2 text-xs text-ink-muted tabular-nums">· {formatMoney(product.weekly_price)}/week</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {showCompare && (
                <button
                  onClick={handleCompare}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${isCompared ? 'border-teal bg-teal-soft text-teal-dark' : 'border-surface-line text-ink-muted hover:border-navy'}`}
                >
                  <Scale className="w-3.5 h-3.5" /> {isCompared ? 'Added' : 'Compare'}
                </button>
              )}
              <Link to={`/products/${product.id}`} className="px-4 py-1.5 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors">
                View Details
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className="group bg-white rounded-2xl border border-surface-line shadow-card hover:shadow-card-hover transition-shadow duration-200 overflow-hidden flex flex-col"
    >
      <Link to={`/products/${product.id}`} className="relative block aspect-[4/3] bg-surface-low overflow-hidden">
        <img
          src={product.primary_image || '/images/macbook-pro-14.png'}
          alt={product.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />
        {badgeText ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-navy/90 text-white text-[11px] font-semibold backdrop-blur-sm">
            {badgeText}
          </span>
        ) : (
          <span
            className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shadow-sm ${
              product.is_available ? 'bg-teal text-white' : 'bg-amber-600 text-white'
            }`}
          >
            {product.is_available ? 'Available' : 'Rented'}
          </span>
        )}
        <motion.button
          whileTap={{ scale: 0.8 }}
          onClick={handleWish}
          aria-label="Toggle wishlist"
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center transition-colors"
        >
          <Heart className={`w-4 h-4 transition-colors ${isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-ink-muted'}`} />
        </motion.button>
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
          {product.owner_verified ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
              <BadgeCheck className="w-3.5 h-3.5" /> Verified Student
            </span>
          ) : (
            <span className="text-ink-soft font-medium">{product.owner_name}</span>
          )}
          <span className="inline-flex items-center gap-1 text-ink font-semibold tabular-nums">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            {product.rating_avg ? product.rating_avg.toFixed(1) : 'New'}
            {product.rating_count > 0 && <span className="text-ink-soft font-normal">({product.rating_count})</span>}
          </span>
        </div>

        <Link
          to={`/products/${product.id}`}
          className="font-semibold text-[15px] text-ink group-hover:text-teal transition-colors line-clamp-1"
        >
          {product.title}
        </Link>
        <p className="text-xs text-ink-muted mt-0.5 truncate">
          {product.campus_location} · {product.condition}
        </p>

        <div className="mt-auto pt-3.5 flex items-end justify-between gap-2">
          <div>
            <div className="leading-none">
              <span className="font-display text-xl text-navy tabular-nums">{formatMoney(product.daily_price)}</span>
              <span className="text-xs text-ink-soft">/day</span>
            </div>
            {product.weekly_price && (
              <div className="text-[11px] text-ink-soft mt-0.5 tabular-nums">{formatMoney(product.weekly_price)}/week</div>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {showCompare && (
              <button
                onClick={handleCompare}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  isCompared
                    ? 'border-teal bg-teal-soft text-teal-dark'
                    : 'border-surface-line text-ink-muted hover:border-navy'
                }`}
              >
                {isCompared ? 'Added' : 'Compare'}
              </button>
            )}
            <Link
              to={`/products/${product.id}`}
              className="px-3.5 py-1.5 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              View Details
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
