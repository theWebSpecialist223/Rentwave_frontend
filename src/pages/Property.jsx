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
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [paymentError, setPaymentError] = useState(null)
  const [paymentForm, setPaymentForm] = useState({
    sender: '',
    recipient: '',
    paymentMethod: 'ecocash',
    paymentDetail: '',
  })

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

  const isPaymentFormValid = () => {
    const senderValid = paymentForm.sender.trim().length >= 3
    const recipientValid = /.+@.+\..+/.test(paymentForm.recipient.trim())
    const paymentDetailValid = paymentForm.paymentDetail.trim().length >= 3

    return senderValid && recipientValid && paymentDetailValid
  }

  const handleUnlock = () => {
    if (property?.landlord_contact) {
      return
    }

    if (!showPaymentForm) {
      setShowPaymentForm(true)
      setPaymentError(null)
      return
    }

    if (!isPaymentFormValid()) {
      setPaymentError('Please enter your sender details, a valid recipient email, and the required method details.')
      return
    }

    setUnlocking(true)
    setPaymentError(null)
    setError(null)

    const paymentDetails = {}
    if (paymentForm.paymentMethod === 'ecocash') {
      paymentDetails.ecocash_number = paymentForm.paymentDetail
    } else if (paymentForm.paymentMethod === 'omari') {
      paymentDetails.omari_number = paymentForm.paymentDetail
    } else if (paymentForm.paymentMethod === 'innbucks') {
      paymentDetails.innbucks_account = paymentForm.paymentDetail
    }

    api.post('/payments/unlock/initiate/', {
      order_id: `unlock-all-${Date.now()}`,
      sender: paymentForm.sender,
      recipient: paymentForm.recipient,
      amount: Number(property.unlock_fee),
      currency: 'USD',
      payment_method: paymentForm.paymentMethod,
      payment_details: paymentDetails,
      unlock_all_properties: true,
    })
      .then(() => {
        setShowPaymentForm(false)
        setPaymentForm({ sender: '', recipient: '', paymentMethod: 'ecocash', paymentDetail: '' })
        loadProperty()
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          navigate('/login')
        } else {
          setPaymentError('Payment could not be processed. Please try again.')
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
  const isUnlocked = Boolean(
    property.landlord_contact
    || property.is_unlocked
    || property.access_granted
    || property.has_access
    || property.unlock_status === 'unlocked'
    || property.access_status === 'granted'
    || property.unlock_status === true
    || property.can_view_contact
  )
  const isLocked = property.unlock_required === false ? false : !isUnlocked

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
            {isLocked && (
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Description</h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {property.description || 'A great rental opportunity with landlord contact available on unlock.'}
                </p>
              </div>
            )}

            {!isLocked && (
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
            )}

            <div>
              <h2 className="text-sm font-semibold text-slate-900">Landlord details</h2>
              {isUnlocked ? (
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
              isUnlocked
                ? 'cursor-default bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300'
            }`}
            onClick={handleUnlock}
            disabled={unlocking || isUnlocked}
          >
            {property.landlord_contact
              ? 'Contact unlocked'
              : unlocking
                ? 'Processing payment…'
                : showPaymentForm
                  ? 'Pay and unlock'
                  : `Unlock for $${property.unlock_fee}`}
          </button>

          {showPaymentForm && !property.landlord_contact && (
            <form className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4" onSubmit={(event) => event.preventDefault()}>
              <div className="text-sm font-semibold text-slate-900">Payment details</div>
              <div className="space-y-2">
                <label className="block text-sm text-slate-600">
                  <span className="mb-1 block">Payment method</span>
                  <select
                    value={paymentForm.paymentMethod}
                    onChange={(event) => setPaymentForm((current) => ({ ...current, paymentMethod: event.target.value, paymentDetail: '' }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500"
                  >
                    <option value="ecocash">EcoCash</option>
                    <option value="omari">Omari</option>
                    <option value="innbucks">InnBucks</option>
                  </select>
                </label>

                <label className="block text-sm text-slate-600">
                  <span className="mb-1 block">Sender</span>
                  <input
                    type="text"
                    value={paymentForm.sender}
                    onChange={(event) => setPaymentForm((current) => ({ ...current, sender: event.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500"
                    placeholder="Your phone number or wallet reference"
                  />
                </label>

                <label className="block text-sm text-slate-600">
                  <span className="mb-1 block">Recipient</span>
                  <input
                    type="email"
                    value={paymentForm.recipient}
                    onChange={(event) => setPaymentForm((current) => ({ ...current, recipient: event.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500"
                    placeholder="recipient@example.com"
                  />
                </label>

                <label className="block text-sm text-slate-600">
                  <span className="mb-1 block">
                    {paymentForm.paymentMethod === 'ecocash'
                      ? 'EcoCash number'
                      : paymentForm.paymentMethod === 'omari'
                        ? 'Omari number'
                        : 'InnBucks account'}
                  </span>
                  <input
                    type="text"
                    value={paymentForm.paymentDetail}
                    onChange={(event) => setPaymentForm((current) => ({ ...current, paymentDetail: event.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500"
                    placeholder={paymentForm.paymentMethod === 'ecocash' ? '+263780000000' : paymentForm.paymentMethod === 'omari' ? '+263780000000' : 'InnBucks account reference'}
                  />
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
                Amount: <span className="font-semibold text-slate-900">${Number(property?.unlock_fee || 0).toFixed(2)}</span>
              </div>

              {paymentError && <p className="text-sm text-red-600">{paymentError}</p>}
              <p className="text-xs text-slate-500">Currency is set to USD by default for this unlock request.</p>
            </form>
          )}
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
