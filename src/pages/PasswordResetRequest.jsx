import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'

export default function PasswordResetRequest() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')

    try {
      const response = await api.post('/auth/password-reset/', { email })
      setMessage(response.data.detail)
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to send reset email.')
    }
  }

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white/95 p-8 shadow-2xl shadow-slate-200">
      <div className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-600">Reset password</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-900">Forgot your password?</h1>
        <p className="mt-2 text-slate-600">Enter your email and we’ll send a password reset token to your inbox.</p>
      </div>

      {message && <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}
      {error && <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            required
          />
        </div>
        <button type="submit" className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700">
          Send reset email
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Remembered it? <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">Log in</Link>
      </p>
    </div>
  )
}
