import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, clearTokens, getAccessToken, setTokens } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [wishlistIds, setWishlistIds] = useState([])
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [unreadMessages, setUnreadMessages] = useState(0)

  const refreshCounts = useCallback(async () => {
    if (!getAccessToken()) {
      setWishlistIds([])
      setUnreadNotifications(0)
      setUnreadMessages(0)
      return
    }
    try {
      const [wRes, nRes, mRes] = await Promise.allSettled([
        api.get('/users/wishlist'),
        api.get('/notifications'),
        api.get('/users/messages/conversations'),
      ])
      if (wRes.status === 'fulfilled') setWishlistIds(wRes.value.data?.ids || [])
      if (nRes.status === 'fulfilled') setUnreadNotifications(nRes.value.data?.unread_count || 0)
      if (mRes.status === 'fulfilled') {
        const convs = mRes.value.data?.conversations || []
        setUnreadMessages(convs.reduce((acc, c) => acc + (c.unread_count || 0), 0))
      }
    } catch {
      // silent
    }
  }, [])

  const loadUser = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const res = await api.get('/auth/me')
      setUser(res.data.user)
      await refreshCounts()
    } catch {
      clearTokens()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [refreshCounts])

  useEffect(() => {
    loadUser()
  }, [loadUser])

  const login = async (email, password, rememberMe = false, adminOnly = false) => {
    const endpoint = adminOnly ? '/auth/admin/login' : '/auth/login'
    const res = await api.post(endpoint, { email, password, remember_me: rememberMe })
    setTokens(res.data.access_token, res.data.refresh_token)
    setUser(res.data.user)
    await refreshCounts()
    return res.data.user
  }

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload)
    setTokens(res.data.access_token, res.data.refresh_token)
    setUser(res.data.user)
    await refreshCounts()
    return res.data
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout', {})
    } catch {
      // ignore
    }
    clearTokens()
    setUser(null)
    setWishlistIds([])
    setUnreadNotifications(0)
    setUnreadMessages(0)
  }

  const toggleWishlist = async (productId) => {
    if (!user) return { requiresAuth: true }
    const res = await api.post(`/users/wishlist/${productId}`, {})
    const wishlisted = res.data.wishlisted
    setWishlistIds((prev) =>
      wishlisted ? Array.from(new Set([...prev, productId])) : prev.filter((id) => id !== productId)
    )
    return { wishlisted }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        register,
        logout,
        loadUser,
        wishlistIds,
        toggleWishlist,
        unreadNotifications,
        unreadMessages,
        refreshCounts,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
