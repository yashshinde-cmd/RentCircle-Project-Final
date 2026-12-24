import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Trash2 } from 'lucide-react'
import { api, formatMoney } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function WishlistPage() {
  const { user, toggleWishlist } = useAuth()
  const { toast } = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    api.get('/users/wishlist')
      .then((res) => setItems(res.data.items || []))
      .finally(() => setLoading(false))
  }, [user])

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <Heart className="w-10 h-10 text-ink-soft mx-auto mb-3" />
        <h2 className="font-display text-2xl text-navy">Sign in to see your wishlist</h2>
        <Link to="/login" className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold">Login</Link>
      </div>
    )
  }

  const handleRemove = async (id) => {
    await toggleWishlist(id)
    setItems((prev) => prev.filter((p) => p.id !== id))
    toast('Removed from wishlist', 'info')
  }

  return (
    <div className="max-w-market mx-auto px-4 sm:px-6 py-8">
      <h1 className="font-display text-3xl text-navy mb-2">My Wishlist</h1>
      <p className="text-sm text-ink-muted mb-6">Saved campus rentals ready when you need them.</p>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">{[0, 1, 2].map((i) => <div key={i} className="h-72 rounded-2xl rc-skeleton" />)}</div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-surface-line p-12 text-center shadow-card">
          <Heart className="w-10 h-10 text-ink-soft mx-auto mb-2" />
          <h3 className="font-display text-xl text-navy">Your wishlist is empty</h3>
          <Link to="/explore" className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-teal text-white text-sm font-semibold">Explore Rentals</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-surface-line shadow-card overflow-hidden flex flex-col">
              <Link to={`/products/${p.id}`} className="aspect-[4/3] bg-surface-low overflow-hidden block relative">
                <img src={p.primary_image} alt={p.title} className="w-full h-full object-cover" />
                <span className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${p.is_available ? 'bg-teal text-white' : 'bg-amber-600 text-white'}`}>
                  {p.is_available ? 'Available' : 'Rented'}
                </span>
              </Link>
              <div className="p-4 flex flex-col flex-1">
                <div className="font-semibold text-ink">{p.title}</div>
                <div className="text-xs text-ink-muted mt-0.5">{p.campus_location}</div>
                <div className="mt-auto pt-4 flex items-center justify-between">
                  <span className="font-display text-xl text-navy tabular-nums">{formatMoney(p.daily_price)}<span className="text-xs font-sans text-ink-soft">/day</span></span>
                  <div className="flex gap-2">
                    <button onClick={() => handleRemove(p.id)} className="p-2 rounded-lg border border-surface-line text-rose-600 hover:bg-rose-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Link to={`/products/${p.id}`} className="px-3.5 py-2 rounded-lg bg-navy text-white text-xs font-semibold">
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
