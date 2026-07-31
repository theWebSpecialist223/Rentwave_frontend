import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import PropertyImage from '../components/PropertyImage'

const UNLOCK_FEE = 2
const POLL_INTERVAL_MS = 4000
const POLL_TIMEOUT_MS = 5 * 60 * 1000 // give up after 5 minutes; backend expires the txn after 15
const PHONE_RE = /^(\+263\d{9}|0263\d{9}|0\d{9})$/

function PropertyDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton aspect-21/9 w-full rounded-2xl" />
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

// Small hover/focus tooltip. Keeps the trigger keyboard-accessible and
// doesn't rely on the native `title` attribute, which is inconsistent
// across browsers and unstyleable.
function Tooltip({ text, children }) {
  return (
    <span className="group relative inline-flex items-center">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-56 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-xs leading-relaxed text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {text}
        <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
      </span>
    </span>
  )
}

function InfoIcon({ label }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="ml-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-600 outline-none transition hover:bg-slate-300 focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      i
    </button>
  )
}

const METHOD_COPY = {
  ecocash: {
    label: 'EcoCash',
    detailLabel: 'EcoCash number',
    placeholder: '+263780000000',
    tooltip: "You'll get a payment prompt on your phone — approve it there to complete the unlock.",
  },
  omari: {
    label: 'Omari',
    detailLabel: 'Omari number',
    placeholder: '+263780000000',
    tooltip: "You'll receive an SMS code (OTP) — enter it here to confirm the payment.",
  },
  innbucks: {
    label: 'InnBucks',
    detailLabel: 'Phone number',
    placeholder: '0780000000',
    tooltip: "We'll show a QR code and a payment code — scan it (or enter the code) in your InnBucks app.",
  },
}

export default function Property() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [property, setProperty] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeImage, setActiveImage] = useState(0)

  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('ecocash')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [paymentError, setPaymentError] = useState(null)
  const [initiating, setInitiating] = useState(false)

  // Populated once /unlock/initiate/ succeeds.
  const [orderId, setOrderId] = useState(null)
  const [methodResult, setMethodResult] = useState(null) // { qrcode, code, ecocash_status, omari_otp_reference }
  const [txnStatus, setTxnStatus] = useState(null) // 'pending' | 'paid' | 'failed'

  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState(null)
  const [confirmingOtp, setConfirmingOtp] = useState(false)

  const pollTimerRef = useRef(null)
  const pollDeadlineRef = useRef(null)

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

  useEffect(() => stopPolling, [])

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current)
      pollTimerRef.current = null
    }
  }

  const resetUnlockFlow = () => {
    stopPolling()
    setShowPaymentForm(false)
    setOrderId(null)
    setMethodResult(null)
    setTxnStatus(null)
    setOtp('')
    setOtpError(null)
    setPhoneNumber('')
  }

  const pollStatus = (currentOrderId) => {
    if (Date.now() > pollDeadlineRef.current) {
      setTxnStatus('failed')
      setPaymentError('This payment is taking longer than expected. Please try again.')
      return
    }

    api.get(`/payments/unlock/status/${currentOrderId}/`)
      .then((res) => {
        const status = res.data.status
        setTxnStatus(status)

        if (status === 'paid') {
          stopPolling()
          loadProperty()
        } else if (status === 'failed') {
          stopPolling()
          setPaymentError('Payment failed. Please try again.')
        } else {
          pollTimerRef.current = setTimeout(() => pollStatus(currentOrderId), POLL_INTERVAL_MS)
        }
      })
      .catch(() => {
        // Transient error checking status — keep polling rather than
        // giving up, the backend itself tolerates brief hiccups the same way.
        pollTimerRef.current = setTimeout(() => pollStatus(currentOrderId), POLL_INTERVAL_MS)
      })
  }

  const startPolling = (currentOrderId) => {
    pollDeadlineRef.current = Date.now() + POLL_TIMEOUT_MS
    setTxnStatus('pending')
    pollTimerRef.current = setTimeout(() => pollStatus(currentOrderId), POLL_INTERVAL_MS)
  }

  const handleUnlock = () => {
    if (property?.landlord_contact) return

    if (!showPaymentForm) {
      setShowPaymentForm(true)
      setPaymentError(null)
      return
    }

    if (!PHONE_RE.test(phoneNumber.trim())) {
      setPaymentError('Enter a valid number, e.g. +263780000000, 0263780000000, or 0780000000.')
      return
    }

    setInitiating(true)
    setPaymentError(null)
    setError(null)

    api.post('/payments/unlock/initiate/', {
      payment_method: paymentMethod,
      phone_number: phoneNumber.trim(),
    })
      .then((res) => {
        setOrderId(res.data.order_id)
        setMethodResult(res.data)

        if (paymentMethod === 'omari') {
          // Omari needs an OTP typed in before it's confirmed — don't
          // start polling until that's submitted.
          setTxnStatus('awaiting_otp')
        } else {
          startPolling(res.data.order_id)
        }
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          navigate('/login')
        } else {
          setPaymentError(err.response?.data?.detail || 'Payment could not be started. Please try again.')
        }
      })
      .finally(() => setInitiating(false))
  }

  const handleConfirmOtp = () => {
    if (otp.trim().length < 4) {
      setOtpError('Enter the code you received by SMS.')
      return
    }

    setConfirmingOtp(true)
    setOtpError(null)

    api.post(`/payments/unlock/omari/confirm/${orderId}/`, { otp: otp.trim() })
      .then((res) => {
        if (res.data.status === 'paid') {
          setTxnStatus('paid')
          loadProperty()
        } else {
          setTxnStatus('failed')
          setOtpError('That code did not work. Please try again.')
        }
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          navigate('/login')
        } else {
          setOtpError(err.response?.data?.detail || 'Could not confirm the code. Please try again.')
        }
      })
      .finally(() => setConfirmingOtp(false))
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

  const images = property.images?.length ? property.images.map((img) => img.image) : []
  const mainImage = images[activeImage]
  const isUnlocked = Boolean(property.is_unlocked || property.landlord_contact)
  const methodCopy = METHOD_COPY[paymentMethod]

  return (
    <div className="space-y-6">
      {images.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="aspect-[21/9] w-full overflow-hidden bg-slate-100">
            <PropertyImage
              src={mainImage}
              alt={property.title || `Property ${property.id}`}
              className="h-full w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto border-t border-slate-100 p-3">
              {images.map((url, index) => (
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
          <p className="mt-2 text-sm text-slate-500">Unlock fee: ${UNLOCK_FEE.toFixed(2)}</p>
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
              {isUnlocked && property.landlord_contact ? (
                <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
                      {(property.landlord_contact.username || '?')[0].toUpperCase()}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{property.landlord_contact.username}</p>
                      <p className="text-sm text-slate-600">{property.landlord_contact.email}</p>
                      {property.landlord_contact.phone_number && (
                        <p className="text-sm text-slate-600">{property.landlord_contact.phone_number}</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  Unlock landlord contact details to reach out directly.
                </p>
              )}
            </div>
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Unlock landlord</p>
          <p className="mt-3 text-slate-600">
            Pay a once-off ${UNLOCK_FEE.toFixed(2)} to unlock every landlord's contact details, forever.
          </p>

          {!isUnlocked && (
            <button
              type="button"
              className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300"
              onClick={handleUnlock}
              disabled={initiating || (showPaymentForm && orderId)}
            >
              {initiating
                ? 'Starting payment…'
                : showPaymentForm
                  ? 'Pay and unlock'
                  : `Unlock for $${UNLOCK_FEE.toFixed(2)}`}
            </button>
          )}
          {isUnlocked && (
            <div className="mt-5 w-full rounded-xl bg-emerald-50 px-4 py-3 text-center text-sm font-semibold text-emerald-700 ring-1 ring-emerald-100">
              Contact unlocked
            </div>
          )}

          {/* Step 1: choose method + enter phone number */}
          {showPaymentForm && !isUnlocked && !orderId && (
            <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center text-sm font-semibold text-slate-900">
                Payment details
                <Tooltip text="Pick your mobile money provider and the number you'll pay from. We only ever charge the one-time unlock fee.">
                  <InfoIcon label="About the payment process" />
                </Tooltip>
              </div>

              <label className="block text-sm text-slate-600">
                <span className="mb-1 flex items-center">
                  Payment method
                  <Tooltip text={methodCopy.tooltip}>
                    <InfoIcon label={`About paying with ${methodCopy.label}`} />
                  </Tooltip>
                </span>
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500"
                >
                  <option value="ecocash">EcoCash</option>
                  <option value="omari">Omari</option>
                  <option value="innbucks">InnBucks</option>
                </select>
              </label>

              <label className="block text-sm text-slate-600">
                <span className="mb-1 block">{methodCopy.detailLabel}</span>
                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500"
                  placeholder={methodCopy.placeholder}
                />
              </label>

              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
                Amount: <span className="font-semibold text-slate-900">${UNLOCK_FEE.toFixed(2)} USD</span>
              </div>

              {paymentError && <p className="text-sm text-red-600">{paymentError}</p>}
            </div>
          )}

          {/* Step 2a: InnBucks — QR code + code */}
          {orderId && paymentMethod === 'innbucks' && methodResult && txnStatus !== 'paid' && (
            <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
              <div className="flex items-center justify-center text-sm font-semibold text-slate-900">
                Scan to pay
                <Tooltip text="Open your InnBucks app, scan this code (or type the code below manually), and approve the payment.">
                  <InfoIcon label="How to pay with InnBucks" />
                </Tooltip>
              </div>
              {methodResult.qrcode && (
                <img
                  src={`data:image/png;base64,${methodResult.qrcode}`}
                  alt="InnBucks payment QR code"
                  className="mx-auto h-40 w-40 rounded-lg border border-slate-200 bg-white p-2"
                />
              )}
              {methodResult.code && (
                <p className="text-sm text-slate-600">
                  Or enter code: <span className="font-mono font-semibold text-slate-900">{methodResult.code}</span>
                </p>
              )}
              <StatusLine status={txnStatus} />
            </div>
          )}

          {/* Step 2b: EcoCash — push prompt message */}
          {orderId && paymentMethod === 'ecocash' && methodResult && txnStatus !== 'paid' && (
            <div className="mt-4 space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
              <div className="flex items-center justify-center text-sm font-semibold text-slate-900">
                Check your phone
                <Tooltip text="EcoCash sends a payment prompt straight to your phone — approve it there to finish.">
                  <InfoIcon label="How to pay with EcoCash" />
                </Tooltip>
              </div>
              <p className="text-sm text-slate-600">
                {methodResult.ecocash_status || 'Approve the payment prompt sent to your phone.'}
              </p>
              <StatusLine status={txnStatus} />
            </div>
          )}

          {/* Step 2c: Omari — OTP entry */}
          {orderId && paymentMethod === 'omari' && methodResult && txnStatus !== 'paid' && (
            <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center text-sm font-semibold text-slate-900">
                Enter the code we texted you
                <Tooltip text="Omari sends a one-time code by SMS to confirm you authorized this payment.">
                  <InfoIcon label="About the Omari confirmation code" />
                </Tooltip>
              </div>
              {methodResult.omari_otp_reference && (
                <p className="text-xs text-slate-500">Reference: {methodResult.omari_otp_reference}</p>
              )}
              <input
                type="text"
                inputMode="numeric"
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500"
                placeholder="4–6 digit code"
              />
              {otpError && <p className="text-sm text-red-600">{otpError}</p>}
              <button
                type="button"
                onClick={handleConfirmOtp}
                disabled={confirmingOtp}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {confirmingOtp ? 'Confirming…' : 'Confirm code'}
              </button>
            </div>
          )}

          {/* Failure state — offer to start over */}
          {txnStatus === 'failed' && (
            <div className="mt-3 space-y-2">
              <p className="text-sm text-red-600">{paymentError || 'Payment failed.'}</p>
              <button
                type="button"
                onClick={resetUnlockFlow}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Try again
              </button>
            </div>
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

function StatusLine({ status }) {
  if (status === 'pending') {
    return (
      <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" />
        Waiting for payment confirmation…
      </p>
    )
  }
  return null
}