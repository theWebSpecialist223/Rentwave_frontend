import { useUnlockFlow, UNLOCK_FEE, METHOD_COPY } from '../hooks/UseUnlockFlow'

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

/**
 * @param {boolean} isUnlocked - whether this tenant already has an active unlock.
 * @param {() => void} onUnlocked - called once payment is confirmed; caller
 *   should refetch whatever data reflects unlock status (e.g. the property list).
 * @param {'card' | 'inline'} variant - 'card' renders a standalone bordered
 *   panel (for the Home page); 'inline' renders just the controls (for
 *   embedding inside an existing panel, e.g. a property detail sidebar).
 */
export default function UnlockLandlordsCard({ isUnlocked, onUnlocked, variant = 'card' }) {
  const {
    showPaymentForm,
    paymentMethod,
    setPaymentMethod,
    phoneNumber,
    setPhoneNumber,
    paymentError,
    initiating,
    orderId,
    methodResult,
    txnStatus,
    otp,
    setOtp,
    otpError,
    confirmingOtp,
    openPaymentForm,
    submitPayment,
    confirmOtp,
    resetUnlockFlow,
  } = useUnlockFlow(onUnlocked)

  const methodCopy = METHOD_COPY[paymentMethod]

  const handlePrimaryClick = () => {
    if (isUnlocked) return
    if (!showPaymentForm) {
      openPaymentForm()
    } else {
      submitPayment()
    }
  }

  const content = (
    <>
      {!isUnlocked && (
        <button
          type="button"
          className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300"
          onClick={handlePrimaryClick}
          disabled={initiating || (showPaymentForm && orderId)}
        >
          {initiating
            ? 'Starting payment…'
            : showPaymentForm
              ? 'Pay and unlock'
              : `Unlock every landlord for $${UNLOCK_FEE.toFixed(2)}`}
        </button>
      )}
      {isUnlocked && (
        <div className="w-full rounded-xl bg-emerald-50 px-4 py-3 text-center text-sm font-semibold text-emerald-700 ring-1 ring-emerald-100">
          Landlord contacts unlocked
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
            onClick={confirmOtp}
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
    </>
  )

  if (variant === 'inline') {
    return content
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Unlock landlords</p>
      <p className="mt-3 text-slate-600">
        Pay a once-off ${UNLOCK_FEE.toFixed(2)} to unlock every landlord's contact details, forever — no need to open a
        listing first.
      </p>
      <div className="mt-5">{content}</div>
    </div>
  )
}