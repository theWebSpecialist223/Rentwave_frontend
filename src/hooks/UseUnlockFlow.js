import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

export const UNLOCK_FEE = 2
const POLL_INTERVAL_MS = 4000
const POLL_TIMEOUT_MS = 5 * 60 * 1000 // backend expires the txn after 15 min; give up client-side sooner
const PHONE_RE = /^(\+263\d{9}|0263\d{9}|0\d{9})$/

export const METHOD_COPY = {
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

/**
 * Encapsulates the whole $2 tenant-wide unlock flow: starting a payment,
 * polling for its result, and confirming an Omari OTP. Unlocking is
 * global (not tied to a specific property), so this hook can be used
 * from the listings page, a property detail page, or anywhere else.
 *
 * @param {() => void} onUnlocked - called once the payment is confirmed paid.
 */
export function useUnlockFlow(onUnlocked) {
  const navigate = useNavigate()

  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('ecocash')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [paymentError, setPaymentError] = useState(null)
  const [initiating, setInitiating] = useState(false)

  const [orderId, setOrderId] = useState(null)
  const [methodResult, setMethodResult] = useState(null)
  const [txnStatus, setTxnStatus] = useState(null) // 'pending' | 'paid' | 'failed' | 'awaiting_otp'

  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState(null)
  const [confirmingOtp, setConfirmingOtp] = useState(false)

  const pollTimerRef = useRef(null)
  const pollDeadlineRef = useRef(null)

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current)
      pollTimerRef.current = null
    }
  }

  useEffect(() => stopPolling, [])

  const resetUnlockFlow = () => {
    stopPolling()
    setShowPaymentForm(false)
    setOrderId(null)
    setMethodResult(null)
    setTxnStatus(null)
    setOtp('')
    setOtpError(null)
    setPhoneNumber('')
    setPaymentError(null)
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
          onUnlocked?.()
        } else if (status === 'failed') {
          stopPolling()
          setPaymentError('Payment failed. Please try again.')
        } else {
          pollTimerRef.current = setTimeout(() => pollStatus(currentOrderId), POLL_INTERVAL_MS)
        }
      })
      .catch(() => {
        pollTimerRef.current = setTimeout(() => pollStatus(currentOrderId), POLL_INTERVAL_MS)
      })
  }

  const startPolling = (currentOrderId) => {
    pollDeadlineRef.current = Date.now() + POLL_TIMEOUT_MS
    setTxnStatus('pending')
    pollTimerRef.current = setTimeout(() => pollStatus(currentOrderId), POLL_INTERVAL_MS)
  }

  const openPaymentForm = () => {
    setShowPaymentForm(true)
    setPaymentError(null)
  }

  const submitPayment = () => {
    if (!PHONE_RE.test(phoneNumber.trim())) {
      setPaymentError('Enter a valid number, e.g. +263780000000, 0263780000000, or 0780000000.')
      return
    }

    setInitiating(true)
    setPaymentError(null)

    api.post('/payments/unlock/initiate/', {
      payment_method: paymentMethod,
      phone_number: phoneNumber.trim(),
    })
      .then((res) => {
        setOrderId(res.data.order_id)
        setMethodResult(res.data)

        if (paymentMethod === 'omari') {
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

  const confirmOtp = () => {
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
          onUnlocked?.()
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

  return {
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
  }
}