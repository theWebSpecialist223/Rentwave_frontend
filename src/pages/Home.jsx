import { useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import PropertyCard from '../components/PropertyCard'
import PropertyCardSkeleton from '../components/PropertyCardSkeleton'
import UnlockLandlordsCard from '../components/UnlockLandlordsCard'

export default function Home() {
  const [properties, setProperties] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [propertyType, setPropertyType] = useState('all')
  const [maxPrice, setMaxPrice] = useState('')
  const [sortBy, setSortBy] = useState('newest')

  const loadProperties = () =>
    api.get('/properties/')
      .then((res) => setProperties(res.data))
      .catch(() => {
        setError('Unable to load properties. Please try again later.')
      })

  useEffect(() => {
    loadProperties().finally(() => setLoading(false))
  }, [])

  // Unlocking is tenant-wide, not per-property, so every property in the
  // list reflects the same unlock state — reading it off the first one
  // (if any) is enough to know whether this tenant already has access.
  const isUnlocked = properties.length > 0 && properties[0].is_unlocked

  const propertyTypes = useMemo(() => {
    const types = [...new Set(properties.map((property) => property.property_type).filter(Boolean))]
    return ['all', ...types.sort()]
  }, [properties])

  const filteredProperties = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const maxPriceValue = Number(maxPrice)

    return properties
      .filter((property) => {
        const haystack = [
          property.title,
          property.address,
          property.city,
          property.property_type,
          property.description,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        const matchesQuery = !query || haystack.includes(query)
        const matchesType = propertyType === 'all' || property.property_type?.toLowerCase() === propertyType.toLowerCase()
        const matchesPrice = !maxPriceValue || Number(property.rental_price) <= maxPriceValue

        return matchesQuery && matchesType && matchesPrice
      })
      .sort((a, b) => {
        if (sortBy === 'price-low') {
          return Number(a.rental_price) - Number(b.rental_price)
        }

        if (sortBy === 'price-high') {
          return Number(b.rental_price) - Number(a.rental_price)
        }

        if (sortBy === 'title') {
          return (a.title || '').localeCompare(b.title || '')
        }

        return (b.id || 0) - (a.id || 0)
      })
  }, [maxPrice, properties, propertyType, searchQuery, sortBy])

  const hasActiveFilters = Boolean(searchQuery || propertyType !== 'all' || maxPrice)

  return (
    <div className="space-y-10">
      <section
        className="relative overflow-hidden rounded-3xl border border-slate-200 px-8 py-12 shadow-xl shadow-slate-200/70 sm:px-12 sm:py-16"
        style={{
          backgroundImage: "linear-gradient(90deg, rgba(2, 6, 23, 0.8) 0%, rgba(15, 23, 42, 0.55) 45%, rgba(15, 23, 42, 0.2) 100%), url('https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1600&q=80')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="relative max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-200">RentWave</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Find your next rental and connect with landlords instantly.
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-100">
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

      {!loading && (
        <UnlockLandlordsCard
          isUnlocked={isUnlocked}
          onUnlocked={loadProperties}
        />
      )}

      <section>
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-slate-900">Available rentals</h2>
          <p className="mt-1 text-sm text-slate-500">Explore properties and unlock landlord details when you are ready.</p>
        </div>

        <div className="mb-6 rounded-3xl border border-indigo-100 bg-linear-to-br from-white via-indigo-50/70 to-violet-50 p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Search & filter</p>
                  <p className="text-xs text-slate-500">Find the perfect place faster</p>
                </div>
              </div>
              {hasActiveFilters && (
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                  Filters active
                </span>
              )}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                <span>Search</span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Title, city, or address"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                <span>Property type</span>
                <select
                  value={propertyType}
                  onChange={(event) => setPropertyType(event.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  {propertyTypes.map((type) => (
                    <option key={type} value={type}>
                      {type === 'all' ? 'All types' : type}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                <span>Max rent</span>
                <input
                  type="number"
                  min="0"
                  value={maxPrice}
                  onChange={(event) => setMaxPrice(event.target.value)}
                  placeholder="Any price"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                <span>Sort by</span>
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="newest">Newest</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="title">Title A–Z</option>
                </select>
              </label>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50/80 px-3 py-2.5">
              <p className="text-sm text-slate-500">
                Showing {filteredProperties.length} of {properties.length} listing{properties.length === 1 ? '' : 's'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setPropertyType('all')
                    setMaxPrice('')
                    setSortBy('newest')
                  }}
                  className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
                >
                  Clear filters
                </button>
              )}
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
            {filteredProperties.length === 0 && !error ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 px-8 py-16 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
                  </svg>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                  {properties.length === 0 ? 'No listings yet' : 'No listings match your filters'}
                </h3>
                <p className="mt-2 text-slate-500">
                  {properties.length === 0 ? 'Check back soon — new rentals are added regularly.' : 'Try a broader search or clear one of the filters.'}
                </p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProperties.map((property) => (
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