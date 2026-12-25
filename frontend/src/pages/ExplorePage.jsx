import React, { useEffect, useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, LayoutGrid, List, Bookmark, SlidersHorizontal, X } from 'lucide-react'
import { api, formatMoney } from '../lib/api'
import { ProductCard } from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const RECENT_KEY = 'rc_recently_viewed'

export function ExplorePage() {
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const { toast } = useToast()

  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState('grid')
  const [mobileFilter, setMobileFilter] = useState(false)
  const [savedSearches, setSavedSearches] = useState([])
  const [recentlyViewed, setRecentlyViewed] = useState([])

  // Filter state initialized from URL
  const [searchInput, setSearchInput] = useState(params.get('q') || '')
  const category = params.get('category') || 'all'
  const campus = params.get('campus') || ''
  const maxPrice = params.get('max_price') || '2000'
  const condition = params.get('condition') || ''
  const minRating = params.get('min_rating') || ''
  const verifiedOnly = params.get('verified_only') === 'true'
  const availableOnly = params.get('available_only') === 'true'
  const sort = params.get('sort') || 'popular'
  const page = Number(params.get('page') || 1)

  const updateParam = (key, val) => {
    const next = new URLSearchParams(params)
    if (!val || val === 'all') next.delete(key)
    else next.set(key, String(val))
    if (key !== 'page') next.delete('page')
    setParams(next)
  }

  const clearAll = () => {
    setSearchInput('')
    setParams({})
  }

  useEffect(() => {
    api.get('/products/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {})
    try {
      setRecentlyViewed(JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'))
    } catch {
      setRecentlyViewed([])
    }
  }, [])

  useEffect(() => {
    if (user) {
      api.get('/users/saved-searches').then((r) => setSavedSearches(r.data.items || [])).catch(() => {})
    }
  }, [user])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (params.get('q')) qs.set('q', params.get('q'))
      if (category !== 'all') qs.set('category', category)
      if (campus) qs.set('campus', campus)
      if (params.get('max_price')) qs.set('max_price', params.get('max_price'))
      if (condition) qs.set('condition', condition)
      if (minRating) qs.set('min_rating', minRating)
      if (verifiedOnly) qs.set('verified_only', 'true')
      if (availableOnly) qs.set('available_only', 'true')
      qs.set('sort', sort)
      qs.set('page', String(page))
      qs.set('per_page', '9')

      const res = await api.get(`/products?${qs.toString()}`)
      setProducts(res.data.products || [])
      setMeta(res.meta || { total: 0, page: 1, pages: 1 })
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [params, category, campus, condition, minRating, verifiedOnly, availableOnly, sort, page, toast])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const handleSaveSearch = async () => {
    if (!user) {
      toast('Sign in to save searches.', 'info')
      return
    }
    const label = [params.get('q'), category !== 'all' ? category : null, campus || null].filter(Boolean).join(' · ') || `Campus rentals ≤ ₹${maxPrice}/day`
    try {
      const res = await api.post('/users/saved-searches', {
        label,
        query_params: Object.fromEntries(params.entries()),
      })
      setSavedSearches((prev) => [res.data.saved_search, ...prev])
      toast('Search saved!', 'success')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const FiltersContent = () => (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg text-navy">Filters</h3>
        <button onClick={clearAll} className="text-xs font-semibold text-teal hover:underline">
          Clear All Filters
        </button>
      </div>

      <div>
        <label className="block text-xs font-semibold text-ink mb-1.5">College / Campus</label>
        <select
          value={campus}
          onChange={(e) => updateParam('campus', e.target.value)}
          className="w-full rounded-xl border-surface-line text-sm focus:border-teal focus:ring-teal"
        >
          <option value="">All Campuses</option>
          <option value="KBT">KBT College of Engineering, Nashik</option>
          <option value="KKWIEER">KKWIEER Nashik</option>
          <option value="MET BKC">MET BKC Nashik</option>
          <option value="GES R. H. Sapat">GES R. H. Sapat COE, Nashik</option>
          <option value="Sandip University">Sandip University Nashik</option>
        </select>
      </div>

      <div>
        <div className="flex justify-between text-xs font-semibold mb-1.5">
          <span>Max Daily Price:</span>
          <span className="text-teal tabular-nums">₹{Number(maxPrice).toLocaleString('en-IN')}/day</span>
        </div>
        <input
          type="range"
          min="50"
          max="2000"
          step="50"
          value={maxPrice}
          onChange={(e) => updateParam('max_price', e.target.value)}
          className="w-full accent-teal"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-ink mb-2">Product Condition</label>
        <div className="space-y-1.5">
          {['Like New', 'Good', 'Fair', 'New'].map((cond) => (
            <label key={cond} className="flex items-center gap-2 text-sm text-ink-muted cursor-pointer">
              <input
                type="radio"
                name="condition"
                checked={condition === cond}
                onChange={() => updateParam('condition', condition === cond ? '' : cond)}
                className="text-teal focus:ring-teal"
              />
              {cond}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-ink mb-1.5">Minimum Rating</label>
        <select
          value={minRating}
          onChange={(e) => updateParam('min_rating', e.target.value)}
          className="w-full rounded-xl border-surface-line text-sm focus:border-teal focus:ring-teal"
        >
          <option value="">Any Rating</option>
          <option value="4.5">4.5+ Stars</option>
          <option value="4.0">4.0+ Stars</option>
          <option value="3.5">3.5+ Stars</option>
        </select>
      </div>

      <div className="space-y-2 pt-2 border-t border-surface-line">
        <label className="flex items-center gap-2 text-sm text-ink-muted cursor-pointer">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => updateParam('verified_only', e.target.checked ? 'true' : '')}
            className="rounded text-teal focus:ring-teal"
          />
          Verified Student Only
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-muted cursor-pointer">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => updateParam('available_only', e.target.checked ? 'true' : '')}
            className="rounded text-teal focus:ring-teal"
          />
          Available Today Only
        </label>
      </div>

      {savedSearches.length > 0 && (
        <div className="pt-3 border-t border-surface-line">
          <div className="text-xs font-semibold text-ink mb-2">Saved Searches</div>
          <div className="space-y-1.5">
            {savedSearches.slice(0, 4).map((s) => (
              <button
                key={s.id}
                onClick={() => setParams(s.query_params || {})}
                className="block w-full text-left text-xs text-teal hover:underline truncate"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="max-w-market mx-auto px-4 sm:px-6 py-6">
      {/* Large Search & Save Search Row */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            updateParam('q', searchInput.trim())
          }}
          className="relative flex-1"
        >
          <Search className="w-4 h-4 text-ink-soft absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search by product, category, college, campus, or location"
            className="w-full h-11 pl-11 pr-28 rounded-xl border border-surface-line bg-white text-sm shadow-card focus:border-teal focus:ring-teal"
          />
          <button type="submit" className="absolute right-1.5 top-1.5 h-8 px-4 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors">
            Search
          </button>
        </form>
        <button
          onClick={handleSaveSearch}
          className="h-11 px-4 rounded-xl border border-surface-line bg-white hover:border-teal text-sm font-semibold text-navy inline-flex items-center justify-center gap-2 shadow-card transition-colors"
        >
          <Bookmark className="w-4 h-4 text-teal" /> Save Search
        </button>
        <button
          onClick={() => setMobileFilter(true)}
          className="lg:hidden h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
        >
          <SlidersHorizontal className="w-4 h-4" /> Filters
        </button>
      </div>

      {/* Category Pill Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5">
        <button
          onClick={() => updateParam('category', 'all')}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
            category === 'all' ? 'bg-navy text-white' : 'bg-white border border-surface-line text-ink-muted hover:border-navy'
          }`}
        >
          All Categories
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => updateParam('category', c.slug)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              category === c.slug ? 'bg-navy text-white' : 'bg-white border border-surface-line text-ink-muted hover:border-navy'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-surface-line shadow-card p-5 sticky top-28">
          <FiltersContent />
        </aside>

        {/* Mobile Filter Drawer */}
        {mobileFilter && (
          <div className="fixed inset-0 z-50 bg-navy/60 lg:hidden flex justify-end" onClick={() => setMobileFilter(false)}>
            <div className="w-80 max-w-full bg-white h-full p-5 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-end mb-2">
                <button onClick={() => setMobileFilter(false)} className="p-1.5 rounded-lg hover:bg-surface-low">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <FiltersContent />
            </div>
          </div>
        )}

        {/* Results Grid */}
        <div className="lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl text-navy">Explore Campus Rentals</h1>
              <p className="text-xs text-ink-muted mt-0.5">Showing {meta.total} verified listing{meta.total === 1 ? '' : 's'}</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="h-9 rounded-xl border-surface-line bg-white text-xs font-semibold focus:border-teal focus:ring-teal"
              >
                <option value="popular">Sort: Popularity</option>
                <option value="newest">Sort: Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
              <div className="flex rounded-xl border border-surface-line bg-white overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 ${viewMode === 'grid' ? 'bg-navy text-white' : 'text-ink-muted'}`}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 ${viewMode === 'list' ? 'bg-navy text-white' : 'text-ink-muted'}`}
                  aria-label="List view"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-80 rounded-2xl rc-skeleton" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-3xl border border-surface-line p-12 text-center shadow-card"
            >
              <Search className="w-10 h-10 text-ink-soft mx-auto mb-3" />
              <h3 className="font-display text-xl text-navy">No rentals matched your filters</h3>
              <p className="text-sm text-ink-muted mt-1">Try widening your price range, campus, or search keywords.</p>
              <button onClick={clearAll} className="mt-4 px-5 py-2 rounded-xl bg-teal text-white text-sm font-semibold">
                Clear All Filters
              </button>
            </motion.div>
          ) : (
            <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5' : 'space-y-4'}>
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} showCompare viewMode={viewMode} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {meta.pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <button
                disabled={page <= 1}
                onClick={() => updateParam('page', page - 1)}
                className="px-3.5 py-1.5 rounded-lg border border-surface-line bg-white text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              {Array.from({ length: meta.pages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => updateParam('page', n)}
                  className={`w-8 h-8 rounded-lg text-xs font-semibold ${n === page ? 'bg-navy text-white' : 'bg-white border border-surface-line text-ink'}`}
                >
                  {n}
                </button>
              ))}
              <button
                disabled={page >= meta.pages}
                onClick={() => updateParam('page', page + 1)}
                className="px-3.5 py-1.5 rounded-lg border border-surface-line bg-white text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}

          {/* Recently Viewed */}
          {recentlyViewed.length > 0 && (
            <div className="mt-10 pt-6 border-t border-surface-line">
              <h3 className="font-display text-xl text-navy mb-4">Recently Viewed</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {recentlyViewed.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    to={`/products/${item.id}`}
                    className="bg-white rounded-2xl border border-surface-line p-3 flex items-center gap-3 hover:shadow-card-hover transition-shadow"
                  >
                    <img src={item.primary_image} alt={item.title} className="w-16 h-14 rounded-lg object-cover bg-surface-low" />
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-ink truncate">{item.title}</div>
                      <div className="text-xs text-navy font-display mt-0.5 tabular-nums">{formatMoney(item.daily_price)}/day</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
