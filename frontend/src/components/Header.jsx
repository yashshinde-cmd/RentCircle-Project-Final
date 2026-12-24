import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Search,
  Heart,
  MessageSquare,
  Bell,
  ChevronDown,
  Menu,
  X,
  User,
  LayoutDashboard,
  Package,
  CalendarClock,
  Settings,
  LogOut,
  ShieldCheck,
  MapPin,
  PlusCircle,
} from 'lucide-react'
import { RentCircleLogo } from './RentCircleLogo'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'

export function Header() {
  const { user, logout, wishlistIds, unreadMessages, unreadNotifications } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showSuggest, setShowSuggest] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const [accOpen, setAccOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [categories, setCategories] = useState([])

  const searchRef = useRef(null)

  useEffect(() => {
    api.get('/products/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {})
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setCatOpen(false)
    setAccOpen(false)
    setShowSuggest(false)
  }, [location.pathname])

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setSuggestions([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/products/autocomplete?q=${encodeURIComponent(trimmed)}`)
        setSuggestions(res.data.suggestions || [])
      } catch {
        setSuggestions([])
      }
    }, 180)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggest(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const submitSearch = (e) => {
    e.preventDefault()
    setShowSuggest(false)
    navigate(`/explore${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`)
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-50 bg-navy text-white shadow-nav">
      {/* Main Row */}
      <div className="max-w-market mx-auto px-4 sm:px-6 h-16 flex items-center gap-3 sm:gap-4">
        <Link to="/" className="shrink-0">
          <RentCircleLogo dark />
        </Link>

        {/* Search Bar with Autocomplete */}
        <form
          ref={searchRef}
          onSubmit={submitSearch}
          className="relative flex-1 max-w-2xl hidden md:flex items-center"
        >
          <input
            type="text"
            value={query}
            onFocus={() => setShowSuggest(true)}
            onChange={(e) => {
              setQuery(e.target.value)
              setShowSuggest(true)
            }}
            placeholder="Search MacBook, DSLR, TI-84, MIT North Quad..."
            className="w-full h-10 pl-4 pr-12 rounded-xl bg-white text-ink placeholder:text-ink-soft text-sm focus:outline-none focus:ring-2 focus:ring-teal-accent"
          />
          <button
            type="submit"
            aria-label="Search rentals"
            className="absolute right-0 top-0 h-10 w-11 rounded-r-xl bg-teal-accent hover:bg-teal flex items-center justify-center transition-colors"
          >
            <Search className="w-4 h-4 text-white" />
          </button>

          <AnimatePresence>
            {showSuggest && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="absolute top-12 left-0 right-0 bg-white text-ink rounded-2xl shadow-card-hover border border-surface-line overflow-hidden z-50"
              >
                {suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setShowSuggest(false)
                      setQuery(s.label)
                      if (s.type === 'product') navigate(`/products/${s.id}`)
                      else navigate(`/explore?category=${s.slug}`)
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-surface-low flex items-center justify-between transition-colors border-b last:border-b-0 border-surface-line/60"
                  >
                    <div>
                      <div className="text-sm font-semibold text-ink">{s.label}</div>
                      <div className="text-xs text-ink-muted">{s.sub}</div>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-teal bg-teal-soft/70 px-2 py-0.5 rounded-full">
                      {s.type}
                    </span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Right Actions */}
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <Heart className="w-5 h-5" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-teal-accent text-[10px] font-bold flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            to="/messages"
            aria-label="Messages"
            className="relative p-2 rounded-lg hover:bg-white/10 transition-colors hidden sm:flex"
          >
            <MessageSquare className="w-5 h-5" />
            {unreadMessages > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-[10px] font-bold flex items-center justify-center">
                {unreadMessages}
              </span>
            )}
          </Link>

          <Link
            to={user ? '/dashboard?tab=notifications' : '/login'}
            aria-label="Notifications"
            className="relative p-2 rounded-lg hover:bg-white/10 transition-colors hidden sm:flex"
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-[10px] font-bold flex items-center justify-center">
                {unreadNotifications}
              </span>
            )}
          </Link>

          {!user ? (
            <div className="hidden lg:flex items-center gap-2 ml-1">
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-lg text-sm font-semibold bg-teal-accent hover:bg-teal transition-colors"
              >
                Register
              </Link>
            </div>
          ) : (
            <div className="relative hidden lg:block ml-1">
              <button
                onClick={() => setAccOpen((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-semibold transition-colors"
              >
                <User className="w-4 h-4" />
                <span className="max-w-[110px] truncate">{user.full_name.split(' ')[0]}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${accOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {accOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-56 bg-white text-ink rounded-2xl shadow-card-hover border border-surface-line py-2 z-50"
                  >
                    <div className="px-4 py-2 border-b border-surface-line/70">
                      <div className="font-semibold text-sm truncate">{user.full_name}</div>
                      <div className="text-xs text-ink-muted truncate">{user.email}</div>
                    </div>
                    {[
                      { to: '/profile', icon: User, label: 'My Profile' },
                      { to: '/dashboard', icon: LayoutDashboard, label: 'My Dashboard' },
                      { to: '/dashboard?tab=listings', icon: Package, label: 'My Listings' },
                      { to: '/dashboard?tab=rentals', icon: CalendarClock, label: 'My Rentals' },
                      { to: '/wishlist', icon: Heart, label: 'Wishlist' },
                      { to: '/messages', icon: MessageSquare, label: 'Messages' },
                      { to: '/dashboard?tab=settings', icon: Settings, label: 'Settings' },
                    ].map((item) => (
                      <Link
                        key={item.label}
                        to={item.to}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-ink hover:bg-surface-low transition-colors"
                      >
                        <item.icon className="w-4 h-4 text-ink-muted" />
                        {item.label}
                      </Link>
                    ))}
                    <div className="border-t border-surface-line/70 mt-1 pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" /> Logout
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <Link
            to={user?.role === 'admin' ? '/admin' : '/admin/login'}
            className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/25 hover:bg-white/10 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-teal-container" />
            Admin Portal
          </Link>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="lg:hidden p-2 rounded-lg hover:bg-white/10"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Sub-navigation bar */}
      <div className="bg-navy-dark/90 border-t border-white/10 hidden lg:block">
        <div className="max-w-market mx-auto px-6 h-10 flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-6">
            <Link to="/" className={`hover:text-teal-container transition-colors ${location.pathname === '/' ? 'text-teal-container' : 'text-slate-200'}`}>
              Home
            </Link>
            <Link to="/explore" className={`hover:text-teal-container transition-colors ${location.pathname === '/explore' ? 'text-teal-container' : 'text-slate-200'}`}>
              Explore Rentals
            </Link>

            <div className="relative">
              <button
                onClick={() => setCatOpen((v) => !v)}
                className="flex items-center gap-1 text-slate-200 hover:text-teal-container transition-colors"
              >
                Categories <ChevronDown className={`w-3.5 h-3.5 transition-transform ${catOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {catOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="absolute left-0 mt-2.5 w-60 bg-white text-ink rounded-2xl shadow-card-hover border border-surface-line py-2 z-50"
                  >
                    {categories.map((c) => (
                      <Link
                        key={c.id}
                        to={`/explore?category=${c.slug}`}
                        className="flex items-center justify-between px-4 py-2 text-sm hover:bg-surface-low transition-colors"
                      >
                        <span className="font-medium">{c.name}</span>
                        <span className="text-xs text-ink-soft">{c.product_count}</span>
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link to="/dashboard?tab=rentals" className="text-slate-200 hover:text-teal-container transition-colors">
              My Rentals
            </Link>
            <Link to="/dashboard/add-product" className="flex items-center gap-1 text-teal-container hover:text-white transition-colors">
              <PlusCircle className="w-3.5 h-3.5" /> List Your Product
            </Link>
          </div>
          <div className="flex items-center gap-1.5 text-slate-300 font-medium">
            <MapPin className="w-3.5 h-3.5 text-teal-container" />
            MIT Campus · Cambridge, MA
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-navy-light border-t border-white/10 overflow-hidden"
          >
            <div className="p-4 space-y-3">
              <form onSubmit={submitSearch} className="flex items-center">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search rentals, campus..."
                  className="flex-1 h-10 px-3 rounded-l-xl bg-white text-ink text-sm focus:outline-none"
                />
                <button type="submit" className="h-10 px-4 rounded-r-xl bg-teal-accent text-white">
                  <Search className="w-4 h-4" />
                </button>
              </form>
              <div className="grid grid-cols-2 gap-2 text-sm font-medium">
                <Link to="/" className="px-3 py-2 rounded-lg bg-white/10">Home</Link>
                <Link to="/explore" className="px-3 py-2 rounded-lg bg-white/10">Explore Rentals</Link>
                <Link to="/wishlist" className="px-3 py-2 rounded-lg bg-white/10">Wishlist</Link>
                <Link to="/messages" className="px-3 py-2 rounded-lg bg-white/10">Messages</Link>
                <Link to="/dashboard" className="px-3 py-2 rounded-lg bg-white/10">Dashboard</Link>
                <Link to="/admin/login" className="px-3 py-2 rounded-lg bg-white/10">Admin Portal</Link>
              </div>
              {!user ? (
                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <Link to="/login" className="flex-1 text-center py-2 rounded-lg bg-white/15 font-semibold text-sm">Login</Link>
                  <Link to="/register" className="flex-1 text-center py-2 rounded-lg bg-teal-accent font-semibold text-sm">Register</Link>
                </div>
              ) : (
                <button onClick={handleLogout} className="w-full py-2 rounded-lg bg-rose-600/90 text-white text-sm font-semibold">
                  Logout ({user.full_name.split(' ')[0]})
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
