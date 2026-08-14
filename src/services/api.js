import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || 'https://server.rentwave.co.zw/api/',
  headers: {
    'Content-Type': 'application/json',
  },
})

// The default Content-Type above is correct for normal JSON requests, but
// it silently breaks multipart/form-data uploads (e.g. property image
// uploads): axios won't auto-generate the multipart boundary if a
// Content-Type header is already present, so the request goes out as
// invalid JSON-labeled multipart data and Django rejects it with a 415.
// Deleting the header here (rather than passing `undefined` per-call)
// lets axios/the browser set the correct header + boundary automatically,
// and fixes this for every FormData request in the app, not just one call site.
api.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('rentwave_token')
    }
    return Promise.reject(error)
  },
)

export default api