import { useEffect, useState } from 'react'
import api from '../services/api'
import PropertyCard from '../components/PropertyCard'
import PropertyCardSkeleton from '../components/PropertyCardSkeleton'

export default function Home() {
  const [properties, setProperties] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/properties/')
      .then((res) => setProperties(res.data))
      .catch(() => {
        setError('Unable to load properties. Please try again later.')
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 px-8 py-12 shadow-xl shadow-indigo-200/40 sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-violet-400/20 blur-2xl" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-200">RentWave</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Find your next rental and connect with landlords instantly.
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-indigo-100">
            Browse curated listings, unlock landlord contact details with a small fee, and apply faster than ever.
          </p>
          {!loading && properties.length > 0 && (
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {properties.length} {properties.length === 1 ? 'listing' : 'listings'} available now
            </p>
          )}
        </div>
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">Available rentals</h2>
            <p className="mt-1 text-sm text-slate-500">Explore properties and unlock landlord details when you are ready.</p>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <PropertyCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <>
            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>
            )}
            {properties.length === 0 && !error ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 px-8 py-16 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
                  </svg>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">No listings yet</h3>
                <p className="mt-2 text-slate-500">Check back soon — new rentals are added regularly.</p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {properties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
