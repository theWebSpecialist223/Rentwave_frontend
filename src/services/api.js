import axios from 'axios'

const ACCESS_TOKEN_KEY = 'rentwave_token'
const REFRESH_TOKEN_KEY = 'rentwave_refresh_token'

const baseURL = import.meta.env.VITE_API_BASE || 'https://server.rentwave.co.zw/api/'

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// The default Content-Type above is correct for normal JSON requests, but
// it silently breaks multipart/form-data uploads: axios won't auto-generate
// the multipart boundary if a Content-Type header is already present.
// Deleting it here for FormData bodies lets the browser set the correct
// header + boundary automatically.
api.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  return config
})

function setAccessToken(token) {
  localStorage.setItem(ACCESS_TOKEN_KEY, token)
  api.defaults.headers.common.Authorization = `Bearer ${token}`
  window.dispatchEvent(new CustomEvent('auth:token-refreshed', { detail: { access: token } }))
}

function clearAuth() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  delete api.defaults.headers.common.Authorization
  // AuthContext listens for this to clear its own state and redirect to
  // /login — api.js has no access to React context/router directly, so an
  // event is how it tells the rest of the app "the session just ended."
  window.dispatchEvent(new CustomEvent('auth:unauthorized'))
}

// Prevents multiple simultaneous 401s (e.g. several requests firing at once
// right as the token expires) from each independently triggering their own
// refresh call. The first 401 starts the refresh; every other 401 that
// arrives while it's in flight just waits on the same result.
let isRefreshing = false
let pendingRequests = []

function resolvePending(error, token) {
  pendingRequests.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token)
  })
  pendingRequests = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config: originalRequest, response } = error
    const status = response?.status
    const isAuthEndpoint = originalRequest?.url?.includes('/auth/token')

    if (status !== 401 || isAuthEndpoint || originalRequest._retry) {
      return Promise.reject(error)
    }

    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
    if (!refreshToken) {
      clearAuth()
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingRequests.push({ resolve, reject })
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`
        return api(originalRequest)
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      // Plain axios, not the `api` instance — going through `api` would
      // re-enter this same interceptor if the refresh call itself 401s.
      const { data } = await axios.post(`${baseURL.replace(/\/?$/, '/')}auth/token/refresh/`, {
        refresh: refreshToken,
      })

      setAccessToken(data.access)
      resolvePending(null, data.access)

      originalRequest.headers.Authorization = `Bearer ${data.access}`
      return api(originalRequest)
    } catch (refreshError) {
      resolvePending(refreshError, null)
      clearAuth()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)

export default api
export { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY }