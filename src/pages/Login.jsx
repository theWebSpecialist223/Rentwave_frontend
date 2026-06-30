import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { login, role } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    try {
      await login({ username, password })
      navigate(role === 'landlord' ? '/landlord' : '/')
    } catch (err) {
      setError('Invalid username or password')
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-xl shadow-slate-200/50">
      <div className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-600">Welcome back</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-900">Sign in to RentWave</h1>
        <p className="mt-2 text-slate-600">Access listings, unlock landlord contacts, and manage your rentals.</p>
      </div>

      {error && <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700">Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            required
          />
        </div>
        <button type="submit" className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.98]">
          Log in
        </button>
      </form>

      <div className="mt-6 flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <Link to="/password-reset" className="text-indigo-600 hover:text-indigo-700">Forgot password?</Link>
        <Link to="/signup" className="text-slate-700 hover:text-indigo-700">Create an account</Link>
      </div>
    </div>
  )
}
