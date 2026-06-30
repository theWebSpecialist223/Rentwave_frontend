import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import PropertyImage from '../components/PropertyImage'

function PropertyDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton aspect-[21/9] w-full rounded-2xl" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_380px]">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="skeleton h-6 w-1/3 rounded-lg" />
          <div className="skeleton h-4 w-full rounded-lg" />
          <div className="skeleton h-4 w-2/3 rounded-lg" />
        </div>
        <div className="skeleton h-48 rounded-2xl" />
      </div>
    </div>
  )
}

export default function Property() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [property, setProperty] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [unlocking, setUnlocking] = useState(false)
  const [activeImage, setActiveImage] = useState(0)

  const loadProperty = () =>
    api.get(`/properties/${id}/`)
      .then((res) => {
        setProperty(res.data)
        setActiveImage(0)
      })
      .catch(() => {
        setError('Unable to load property details.')
      })

  useEffect(() => {
    setLoading(true)
    setError(null)
    loadProperty().finally(() => setLoading(false))
  }, [id])

  const handleUnlock = () => {
    setUnlocking(true)
    setError(null)

    api.post('/payments/unlock/', { property_id: property.id })
      .then(() => loadProperty())
      .catch((err) => {
        if (err.response?.status === 401) {
          navigate('/login')
        } else {
          setError('Unable to unlock landlord details.')
        }
      })
      .finally(() => setUnlocking(false))
  }

  if (loading) return <PropertyDetailSkeleton />
  if (error && !property) {
    return <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</div>
  }
  if (!property) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
        Property not found.
      </div>
    )
  }

  const pictures = property.pictures?.length ? property.pictures : []
  const mainImage = pictures[activeImage]

  return (
    <div className="space-y-6">
      {pictures.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="aspect-[21/9] w-full overflow-hidden bg-slate-100">
            <PropertyImage
              src={mainImage}
              alt={property.title || `Property ${property.id}`}
              className="h-full w-full object-cover"
            />
          </div>
          {pictures.length > 1 && (
            <div className="flex gap-2 overflow-x-auto border-t border-slate-100 p-3">
              {pictures.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg ring-2 transition ${
                    activeImage === index ? 'ring-indigo-600' : 'ring-transparent hover:ring-slate-300'
                  }`}
                >
                  <PropertyImage src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="aspect-[21/9] overflow-hidden rounded-2xl border border-slate-200">
          <PropertyImage src={null} alt="" className="h-full w-full" />
        </div>
      )}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.15em] text-indigo-600">Property details</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {property.title || `Property ${property.id}`}
          </h1>
          <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">
            {property.description || 'A great rental opportunity with landlord contact available on unlock.'}
          </p>
        </div>
        <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-5 text-right shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Monthly rent</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">${property.rental_price}</p>
          <p className="mt-2 text-sm text-slate-500">Unlock fee: ${property.unlock_fee}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_340px]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
              {property.property_type}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                property.is_available
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {property.is_available ? 'Available' : 'Unavailable'}
            </span>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Address</h2>
              <p className="mt-1 flex items-start gap-2 text-slate-600">
                <svg className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
                </svg>
                {property.address}
              </p>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-slate-900">Landlord details</h2>
              {property.landlord_contact ? (
                <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
                      {(property.landlord_contact.username || '?')[0].toUpperCase()}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{property.landlord_contact.username}</p>
                      <p className="text-sm text-slate-600">{property.landlord_contact.email}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  Unlock the landlord contact details to reach out directly.
                </p>
              )}
            </div>
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Unlock landlord</p>
          <p className="mt-3 text-slate-600">
            Pay a small fee to unlock owner contact details and apply faster.
          </p>
          <button
            type="button"
            className={`mt-5 w-full rounded-xl px-4 py-3 text-sm font-semibold transition active:scale-[0.98] ${
              property.landlord_contact
                ? 'cursor-default bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300'
            }`}
            onClick={handleUnlock}
            disabled={unlocking || property.landlord_contact}
          >
            {property.landlord_contact
              ? 'Contact unlocked'
              : unlocking
                ? 'Unlocking…'
                : `Unlock for $${property.unlock_fee}`}
          </button>
          <Link
            to="/"
            className="mt-4 flex items-center justify-center gap-1 text-sm font-medium text-indigo-600 transition hover:text-indigo-700"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
            </svg>
            Back to listings
          </Link>
        </aside>
      </div>
    </div>
  )
}
