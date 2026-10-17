import { BrowserRouter, Routes, Route, Link, NavLink, Outlet } from 'react-router-dom'
import Home from './pages/Home'
import Property from './pages/Property'
import Login from './pages/Login'
import Signup from './pages/Signup'
import PasswordResetRequest from './pages/PasswordResetRequest'
import PasswordResetConfirm from './pages/PasswordResetConfirm'
import LandlordDashboard from './pages/LandlordDashboard'
import Welcome from './pages/Welcome'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider, useAuth } from './contexts/AuthContext'

const navLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-indigo-50 text-indigo-700'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`

function AuthNav() {
  const { user, logout, loading, role } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <div className="skeleton h-8 w-24 rounded-lg" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          to="/login"
          className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          Log in
        </Link>
        <Link
          to="/signup"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.98]"
        >
          Sign up
        </Link>
      </div>
    )
  }

  const initial = (user.username || user.email || '?')[0].toUpperCase()

  return (
    <div className="flex items-center gap-3">
      <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 sm:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
          {initial}
        </span>
        <span className="max-w-30 truncate text-sm text-slate-700">{user.username}</span>
      </div>
      {role === 'landlord' && (
        <NavLink to="/landlord" className={navLinkClass}>
          Dashboard
        </NavLink>
      )}
      <button
        onClick={logout}
        className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
      >
        Log out
      </button>
    </div>
  )
}

// Shared chrome (header/nav/footer) for the main app. /welcome intentionally
// sits outside this — it's a standalone landing page for cold ad/social
// traffic, and every extra nav link is another way for that visitor to
// leave before converting.
function Layout() {
  return (
    <div className="flex min-h-screen flex-col text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <nav className="container mx-auto flex items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="group flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm shadow-indigo-200 transition group-hover:bg-indigo-700">
              R
            </span>
            <div>
              <span className="text-lg font-semibold tracking-tight text-slate-900">RentWave</span>
              <p className="hidden text-xs text-slate-500 sm:block">Rental lead marketplace</p>
            </div>
          </Link>

          <div className="flex items-center gap-1 sm:gap-2">
            <NavLink to="/" end className={navLinkClass}>
              Browse
            </NavLink>
            <AuthNav />
          </div>
        </nav>
      </header>

      <main className="container mx-auto flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200/80 bg-white/60">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} RentWave. Find rentals, unlock leads.</p>
          <div className="flex gap-6">
            <Link to="/" className="transition hover:text-indigo-600">Browse listings</Link>
            <Link to="/signup" className="transition hover:text-indigo-600">Create account</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function AppContent() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Standalone — no header/nav/footer. */}
        <Route path="/welcome" element={<Welcome />} />

        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/password-reset" element={<PasswordResetRequest />} />
          <Route path="/password-reset/confirm" element={<PasswordResetConfirm />} />
          <Route
            path="/landlord"
            element={
              <ProtectedRoute role="landlord">
                <LandlordDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/properties/:id" element={<Property />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App