const ACCESS_KEY = 'rc_access_token'
const REFRESH_KEY = 'rc_refresh_token'
const API_BASE = import.meta.env.VITE_API_URL || '/api'

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY)
}
export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY)
}
export function setTokens(accessToken, refreshToken) {
  if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken)
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken)
}
export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

let refreshPromise = null

async function tryRefreshToken() {
  const rt = getRefreshToken()
  if (!rt) return false
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${rt}` },
    })
      .then(async (res) => {
        if (!res.ok) {
          clearTokens()
          return false
        }
        const json = await res.json()
        if (json?.data?.access_token) {
          setTokens(json.data.access_token, json.data.refresh_token)
          return true
        }
        return false
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

export async function apiRequest(path, options = {}, _retry = false) {
  const headers = { ...(options.headers || {}) }
  const isFormData = options.body instanceof FormData
  if (!isFormData && options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  const token = getAccessToken()
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: isFormData ? options.body : options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })

  if (res.status === 401 && !_retry && !path.startsWith('/auth/login') && !path.startsWith('/auth/admin/login') && !path.startsWith('/auth/refresh')) {
    const refreshed = await tryRefreshToken()
    if (refreshed) {
      return apiRequest(path, options, true)
    }
  }

  let payload = null
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    payload = await res.json()
  }

  if (!res.ok) {
    const err = new Error(payload?.message || `Request failed (${res.status})`)
    err.status = res.status
    err.errors = payload?.errors || null
    throw err
  }
  return payload
}

export const api = {
  get: (path) => apiRequest(path, { method: 'GET' }),
  post: (path, body) => apiRequest(path, { method: 'POST', body }),
  put: (path, body) => apiRequest(path, { method: 'PUT', body }),
  delete: (path) => apiRequest(path, { method: 'DELETE' }),
  upload: (path, formData) => apiRequest(path, { method: 'POST', body: formData }),
}

export function formatMoney(n) {
  const val = Number(n || 0)
  return Number.isInteger(val)
    ? `₹${val.toLocaleString('en-IN')}`
    : `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
export function timeAgo(iso) {
  if (!iso) return ''
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}
