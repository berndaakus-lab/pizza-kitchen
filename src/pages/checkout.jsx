import Head from 'next/head'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { ArrowLeft, ChevronDown, Loader2, Minus, Plus, X } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useBranch } from '../context/BranchContext'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/apiClient'
import PayStatus from '../components/PayStatus'
import { isOpen as branchIsOpen, openHoursToday } from '../lib/businessHours'

function formatGHS(amount) {
  return `GH₵ ${Number(amount).toFixed(2)}`
}

function formatMoMo(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 10)
  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
}

export default function Checkout() {
  const router = useRouter()
  const { items, totalAmount, addItem, decrement, clearCart } = useCart()
  const { currentBranch } = useBranch()
  const { customer, silentSignIn } = useAuth()

  const deliveryLocations = currentBranch?.delivery_locations ?? []

  const [name, setName]               = useState('')
  const [location, setLocation]       = useState('')
  const [momoNum, setMomoNum]         = useState('')
  const [notes, setNotes]             = useState('')
  const [loading, setLoading]         = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [toastError, setToastError]   = useState('')
  const [otpState, setOtpState]       = useState(null)
  const [otp, setOtp]                 = useState('')
  const [otpLoading, setOtpLoading]   = useState(false)
  const [gpsLoading, setGpsLoading]   = useState(false)
  const [gpsLink, setGpsLink]         = useState(null)
  const [paidOrder, setPaidOrder]     = useState(null)

  // Redirect to home if cart is empty
  useEffect(() => {
    if (items.length === 0 && !paidOrder) router.replace('/')
  }, [items.length, paidOrder])

  // Pre-fill name from account
  useEffect(() => {
    if (customer) setName(prev => prev || customer.name)
  }, [customer])

  // Reset location when branch changes
  useEffect(() => { setLocation('') }, [currentBranch?.id])

  async function handlePlaceOrder() {
    setToastError('')
    const phone = momoNum.replace(/\s/g, '')

    // The branch may have closed while items were in the cart
    if (!branchIsOpen(currentBranch?.business_hours)) {
      const hours = openHoursToday(currentBranch?.business_hours)
      setToastError(`Sorry, we're closed right now${hours ? ` (today's hours: ${hours})` : ''}. Please order during working hours.`)
      return
    }

    const errs = {}
    if (!name.trim())        errs.name     = 'Please enter your name.'
    if (!location)           errs.location = 'Please select a delivery location.'
    if (phone.length !== 10) errs.momo     = 'Enter a valid 10-digit MoMo number.'
    if (items.length === 0)  errs.momo     = 'Your cart is empty.'
    if (Object.keys(errs).length > 0) { setFieldErrors(errs); return }
    setFieldErrors({})
    setLoading(true)

    try {
      const contactPhone = customer?.phone ?? phone

      const { order, orderToken } = await api('/api/orders/create', {
        customer_name:     name.trim(),
        delivery_location: gpsLink ? `${location}\n${gpsLink}` : location,
        momo_number:       phone,
        contact_phone:     contactPhone,
        items,
        total_amount:      totalAmount,
        branch_id:         currentBranch?.id ?? null,
        notes:             notes.trim() || null,
      })

      const res = await fetch('/api/initiate-payment', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ orderToken }),
      })

      const result = await res.json()
      if (!res.ok) throw new Error(result.message || 'Payment initiation failed.')

      if (result.requiresOtp) {
        setLoading(false)
        setOtpState({ reference: result.reference, orderId: order.id, orderToken })
        return
      }

      pollOrderStatus(order.id, result.reference, orderToken, { uncertain: result.uncertain })
    } catch (err) {
      setToastError(err.message)
      setLoading(false)
    }
  }

  // uncertain = the payment start lost contact with Paystack
  // afterOtp  = restarted right after the customer entered the OTP
  // The customer always gets at least 2 minutes to approve before we say it failed.
  function pollOrderStatus(orderId, reference, orderToken, { uncertain = false, afterOtp = false } = {}) {
    let resolved = false
    let notFoundCount = 0
    const startedAt = Date.now()
    const waited = () => Math.floor((Date.now() - startedAt) / 1000)

    async function handleSuccess(orderData) {
      if (resolved) return
      resolved = true
      clearTimeout(timeoutId)
      setLoading(false)
      const accountInfo = await silentSignIn(orderData.customer_name, orderData.momo_number)
      clearCart()
      setPaidOrder({ ...orderData, _newAccount: accountInfo })
    }

    function handleFailed(reason) {
      if (resolved) return
      resolved = true
      clearTimeout(timeoutId)
      setLoading(false)
      const r = (reason ?? '').toLowerCase()
      let msg = 'Payment failed. Please try again.'
      if (r.includes('insufficient') || r.includes('balance') || r.includes('funds'))
        msg = 'Insufficient MoMo balance. Please top up and try again.'
      else if (r.includes('declined') || r.includes('invalid'))
        msg = 'Payment declined. Please check your MoMo balance and try again.'
      else if (r.includes('timeout') || r.includes('expired'))
        msg = 'Payment timed out. Please try again.'
      else if (r.includes('cancel'))
        msg = 'Payment was cancelled. Try again when ready.'
      else if (r.includes('could not be started'))
        msg = reason
      setToastError(msg)
    }

    // Paystack wants a one-time code before it sends the prompt
    function handleNeedsOtp() {
      if (resolved) return
      resolved = true
      clearTimeout(timeoutId)
      setLoading(false)
      setOtpState({ reference, orderId, orderToken })
    }

    async function loadPaidOrder() {
      const { order } = await api('/api/orders/get', { orderToken })
      handleSuccess(order)
    }

    const verify = async () => {
      const res = await fetch(`/api/verify-payment?reference=${reference}&orderId=${orderId}&waited=${waited()}`)
      return res.json()
    }

    let pollCount = 0
    async function doPoll() {
      if (resolved || !reference) return
      pollCount++
      try {
        const data = await verify()
        if (data.status === 'paid') {
          await loadPaidOrder()
        } else if (data.status === 'failed') {
          handleFailed(data.reason)
        } else if (data.requiresOtp && !(afterOtp && waited() < 30)) {
          // (right after an OTP, Paystack can still say "send_otp" for a few seconds)
          handleNeedsOtp()
        } else if (data.status === 'not_found' && uncertain && ++notFoundCount >= 6) {
          handleFailed('Payment could not be started. Please check your connection and try again.')
        } else if (!resolved) {
          setTimeout(doPoll, pollCount < 10 ? 2000 : 5000)
        }
      } catch {
        if (!resolved) setTimeout(doPoll, 3000)
      }
    }
    setTimeout(doPoll, 2000)

    // After 3 minutes, check once more. The customer may still approve late (the
    // webhook then confirms the order), so tell them not to pay again.
    const timeoutId = setTimeout(async () => {
      if (resolved) return
      try {
        const data = await verify()
        if (data.status === 'paid') return await loadPaidOrder()
        if (data.status === 'failed') return handleFailed(data.reason)
      } catch { /* fall through to the message below */ }
      if (resolved) return
      resolved = true
      setLoading(false)
      setToastError("We haven't received your payment confirmation yet. If you approved it on your phone, your order will be confirmed automatically and you'll get an SMS — please don't pay again.")
    }, 180_000)
  }

  async function handleShareLocation() {
    if (!navigator.geolocation) return
    setGpsLoading(true)
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords
        setGpsLink(`https://maps.google.com/?q=${latitude},${longitude}`)
        setGpsLoading(false)
      },
      () => {
        setGpsLoading(false)
        alert('Could not get your location. Please allow location access and try again.')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  async function handleSubmitOtp() {
    if (!otp.trim() || !otpState) return
    setOtpLoading(true)
    setToastError('')
    try {
      const res = await fetch('/api/submit-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: otp.trim(), reference: otpState.reference }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'OTP submission failed.')
      setOtpState(null)
      setOtp('')
      setLoading(true)
      pollOrderStatus(otpState.orderId, otpState.reference, otpState.orderToken, { afterOtp: true })
    } catch (err) {
      setToastError(err.message)
    } finally {
      setOtpLoading(false)
    }
  }

  return (
    <>
      <Head>
        <title>Your Order · New York Shawarma</title>
        <meta name="theme-color" content="#C00408" />
      </Head>

      <div className="min-h-screen bg-brand-surface flex flex-col">
        {/* Sticky header */}
        <header className="sticky top-0 z-30 bg-brand-dark">
          <div className="max-w-lg mx-auto flex items-center gap-3 px-4 h-[60px]">
            <button
              onClick={() => router.back()}
              className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 text-white active:bg-white/20 transition-colors flex-shrink-0"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="font-bold text-white text-base leading-tight">Your Order</h1>
              {currentBranch && (
                <p className="text-[11px] text-white/50">{items.length} item{items.length !== 1 ? 's' : ''} · {currentBranch.name}</p>
              )}
            </div>
          </div>
        </header>

        {/* Toast error */}
        {toastError && (
          <div className="max-w-lg mx-auto w-full px-4 pt-4">
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-[12px] px-4 py-3">
              <span className="text-red-500 mt-0.5 flex-shrink-0">⚠</span>
              <p className="text-red-600 text-sm font-semibold leading-snug flex-1">{toastError}</p>
              <button onClick={() => setToastError('')} className="text-red-400 flex-shrink-0">
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Scrollable body */}
        <div className="flex-1 max-w-lg mx-auto w-full px-4 py-5 space-y-6 pb-40">

          {/* Cart items */}
          <div className="bg-white rounded-[20px] shadow-card divide-y divide-brand-border">
            {items.map(item => (
              <div key={item.id} className="flex items-start gap-3 p-4">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-brand-dark text-sm leading-tight">{item.name}</p>
                  {item.description && (
                    <p className="text-xs text-brand-text-subtle leading-snug mt-0.5 line-clamp-1">{item.description}</p>
                  )}
                  <p className="text-brand-primary font-semibold text-sm mt-1">
                    {formatGHS(item.price)} × {item.quantity} = {formatGHS(item.price * item.quantity)}
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-brand-muted rounded-[12px] px-2 py-1">
                  <button
                    onClick={() => decrement(item.id)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white shadow-sm active:bg-gray-100"
                  >
                    <Minus size={12} strokeWidth={3} />
                  </button>
                  <span className="w-5 text-center font-extrabold text-sm">{item.quantity}</span>
                  <button
                    onClick={() => addItem(item)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-brand-primary text-white shadow-sm active:opacity-90"
                  >
                    <Plus size={12} strokeWidth={3} />
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-brand-text-subtle font-medium text-sm">Total</span>
              <span className="text-xl font-black text-brand-dark">{formatGHS(totalAmount)}</span>
            </div>
          </div>

          {/* Delivery details form */}
          <div className="space-y-4">
            <h2 className="font-bold text-brand-dark text-base px-1">Delivery Details</h2>

            {/* Delivery location */}
            <div>
              <label className="block text-xs font-bold text-brand-text-subtle uppercase tracking-wider mb-1.5">
                Delivery Location
              </label>
              <div className="relative">
                <select
                  value={location}
                  onChange={e => { setLocation(e.target.value); setFieldErrors(p => ({ ...p, location: '' })) }}
                  className={`w-full border-2 rounded-[12px] px-4 py-3 text-base font-semibold outline-none bg-white appearance-none transition-colors ${fieldErrors.location ? 'border-brand-error bg-red-50' : 'border-brand-border focus:border-brand-primary'}`}
                >
                  <option value="">Select location…</option>
                  {[...deliveryLocations].sort((a, b) => {
                    const aP = a.toLowerCase().includes('pick')
                    const bP = b.toLowerCase().includes('pick')
                    return aP === bP ? 0 : aP ? -1 : 1
                  }).map(loc => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
                <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-text-subtle pointer-events-none" />
              </div>
              {fieldErrors.location && (
                <p className="text-brand-error text-xs font-semibold mt-1 pl-1">{fieldErrors.location}</p>
              )}

              {/* GPS share */}
              {gpsLink ? (
                <div className="mt-2 flex items-center gap-2 bg-green-50 border border-green-200 rounded-[12px] px-3 py-2">
                  <span className="text-green-600 text-sm">📍</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-green-700">Location shared</p>
                    <a href={gpsLink} target="_blank" rel="noreferrer" className="text-[11px] text-green-600 underline truncate block">View on Google Maps</a>
                  </div>
                  <button onClick={() => setGpsLink(null)} className="text-green-400 text-xs font-bold">✕</button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleShareLocation}
                  disabled={gpsLoading}
                  className="mt-2 w-full flex items-center justify-center gap-2 border-2 border-dashed border-brand-border rounded-[12px] py-2.5 text-sm font-semibold text-brand-primary active:bg-brand-muted disabled:opacity-60"
                >
                  {gpsLoading ? <Loader2 size={14} className="animate-spin" /> : <span>📍</span>}
                  {gpsLoading ? 'Getting location…' : 'Share GPS location (optional)'}
                </button>
              )}
            </div>

            {/* Name */}
            <div>
              <label className="block text-xs font-bold text-brand-text-subtle uppercase tracking-wider mb-1.5">
                Your Name
                {customer && name === customer.name && (
                  <span className="ml-2 normal-case font-normal text-brand-primary">· from your account</span>
                )}
              </label>
              <input
                type="text"
                value={name}
                onChange={e => { setName(e.target.value); setFieldErrors(p => ({ ...p, name: '' })) }}
                placeholder="e.g. Kwame Mensah"
                className={`w-full border-2 rounded-[12px] px-4 py-3 text-base font-semibold outline-none transition-colors ${fieldErrors.name ? 'border-brand-error bg-red-50' : 'border-brand-border focus:border-brand-primary'}`}
              />
              {fieldErrors.name && (
                <p className="text-brand-error text-xs font-semibold mt-1 pl-1">{fieldErrors.name}</p>
              )}
            </div>

            {/* MoMo */}
            <div>
              <label className="block text-xs font-bold text-brand-text-subtle uppercase tracking-wider mb-1.5">
                MoMo Number
              </label>
              <input
                type="tel"
                inputMode="numeric"
                value={momoNum}
                onChange={e => { setMomoNum(formatMoMo(e.target.value)); setFieldErrors(p => ({ ...p, momo: '' })) }}
                placeholder="024 XXX XXXX"
                className={`w-full border-2 rounded-[12px] px-4 py-3 text-base font-semibold tracking-widest outline-none transition-colors ${fieldErrors.momo ? 'border-brand-error bg-red-50' : 'border-brand-border focus:border-brand-primary'}`}
              />
              {fieldErrors.momo ? (
                <p className="text-brand-error text-xs font-semibold mt-1 pl-1">{fieldErrors.momo}</p>
              ) : (
                <p className="text-[11px] text-brand-text-subtle mt-1">MTN, Vodafone, or AirtelTigo · SMS confirmation sent here</p>
              )}
            </div>

            {/* Special instructions */}
            <div>
              <label className="block text-xs font-bold text-brand-text-subtle uppercase tracking-wider mb-1.5">
                Special Instructions <span className="normal-case font-normal text-brand-text-subtle">(optional)</span>
              </label>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="e.g. No onions, extra pepper, call when you reach the gate…"
                rows={3}
                maxLength={200}
                className="w-full border-2 border-brand-border rounded-[12px] px-4 py-3 text-sm font-semibold outline-none focus:border-brand-primary transition-colors resize-none"
              />
              <p className="text-[11px] text-brand-text-subtle mt-1 text-right">{notes.length}/200</p>
            </div>
          </div>
        </div>

        {/* Sticky CTA footer */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-brand-border px-4 py-4 safe-bottom">
          <div className="max-w-lg mx-auto space-y-2">
            {otpState ? (
              <div className="space-y-3">
                <p className="font-bold text-brand-dark text-center text-sm">Enter the code sent to your phone</p>
                <p className="text-xs text-brand-text-subtle text-center">
                  A one-time code was sent by SMS to {momoNum}. This usually happens only the first time you pay with this number. Enter it, then approve the MoMo prompt with your PIN.
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="Enter OTP code"
                  className="w-full border-2 border-brand-primary rounded-[12px] px-4 py-3 text-xl font-extrabold tracking-widest text-center outline-none"
                  autoFocus
                />
                <button
                  onClick={handleSubmitOtp}
                  disabled={otpLoading || otp.length < 4}
                  className="w-full bg-brand-primary text-white font-black rounded-[16px] py-4 text-base shadow-button active:opacity-90 disabled:opacity-60 transition-opacity"
                >
                  {otpLoading ? 'Verifying…' : 'Confirm Payment'}
                </button>
                <button
                  onClick={() => { setOtpState(null); setOtp(''); setToastError('') }}
                  className="w-full text-brand-text-subtle text-sm font-semibold py-1"
                >
                  Cancel
                </button>
              </div>
            ) : loading ? (
              <div className="flex flex-col items-center gap-2 py-2">
                <Loader2 size={28} className="animate-spin text-brand-primary" />
                <p className="font-bold text-brand-dark text-center text-sm">Approve the payment on your phone</p>
                <p className="text-xs text-brand-text-subtle text-center">A MoMo prompt has been sent to {momoNum}. Enter your MoMo PIN to approve it. Keep this page open.</p>
              </div>
            ) : (
              <>
                <p className="text-xs text-center text-brand-error font-bold">⚠️ Confirmed orders cannot be cancelled</p>
                <p className="text-xs text-center text-brand-text-subtle">Delivery fee is not included in this total</p>
                <button
                  onClick={handlePlaceOrder}
                  className="w-full bg-brand-primary text-white font-black rounded-[16px] py-4 text-base shadow-button active:opacity-90 transition-opacity"
                >
                  Place Order & Pay {formatGHS(totalAmount)}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Payment success overlay */}
      {paidOrder && (
        <PayStatus order={paidOrder} onDismiss={() => { setPaidOrder(null); router.replace('/') }} />
      )}
    </>
  )
}
