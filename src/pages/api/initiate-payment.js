import axios from 'axios'
import { db } from '../../lib/server/db'
import { readToken } from '../../lib/server/session'
import { toPaystackAmount, detectNetwork } from '../../api/paystack'
import { markFailed } from '../../lib/server/payments'

// A network error or a Paystack server error: we don't know whether the charge
// was created, so it must not be treated as a refusal.
const isUncertain = err => !err.response || err.response.status >= 500

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' })
  }

  // Only whoever placed the order can pay for it. Phone, amount and name all
  // come from the stored order.
  const claims = readToken('order', req.body?.orderToken)
  if (!claims) return res.status(401).json({ message: 'Invalid order. Please try again.' })
  const orderId = claims.oid

  // Claim the order: one charge per order, with the reference saved before
  // Paystack can report back on it.
  const reference = `NYS-${orderId}-${Date.now()}`
  const { data: claimed, error: claimErr } = await db
    .from('orders')
    .update({ paystack_reference: reference, status: 'awaiting_payment' })
    .eq('id', orderId)
    .eq('status', 'pending')
    .select('momo_number, total_amount, customer_name')
  if (claimErr) return res.status(500).json({ message: 'Could not start payment. Please try again.' })
  if (!claimed.length) return res.status(409).json({ message: 'Payment already started for this order.' })

  const { momo_number: cleanPhone, total_amount: amount, customer_name: customerName } = claimed[0]
  const network = detectNetwork(cleanPhone)
  const pesewas = toPaystackAmount(amount)
  const email   = `${cleanPhone}@${process.env.PAYSTACK_EMAIL_DOMAIN || 'newyorkshawarma.example.com'}` // Paystack requires email

  const charge = () => axios.post(
    'https://api.paystack.co/charge',
    {
      amount:   pesewas,
      email,
      currency: 'GHS',
      mobile_money: {
        phone:   cleanPhone,
        provider: network,
      },
      reference,
      metadata: {
        order_id:      orderId,
        customer_name: customerName,
        custom_fields: [
          { display_name: 'Customer Name', variable_name: 'customer_name', value: customerName },
          { display_name: 'Order ID',      variable_name: 'order_id',      value: String(orderId) },
        ],
      },
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      timeout: 25000,
    }
  )

  let paystackRes
  try {
    try {
      paystackRes = await charge()
    } catch (err) {
      if (!isUncertain(err)) throw err
      // One retry with the SAME reference: Paystack can't charge twice for it
      paystackRes = await charge()
    }
  } catch (err) {
    const msg = err.response?.data?.message || err.message || 'Payment initiation failed.'
    console.error('[initiate-payment]', msg)

    // The first attempt did reach Paystack: the charge exists, so wait for it
    if (/duplicate/i.test(msg)) {
      return res.status(200).json({ success: true, reference, requiresOtp: false })
    }
    // Still can't reach Paystack: keep the order open and let the page check
    if (isUncertain(err)) {
      return res.status(200).json({ success: true, reference, requiresOtp: false, uncertain: true })
    }

    await markFailed({ id: orderId }, msg)
    return res.status(400).json({ message: msg })
  }

  const data = paystackRes.data
  if (!data.status) {
    const msg = data.message || 'Paystack charge initiation failed.'
    await markFailed({ id: orderId }, msg)
    return res.status(400).json({ message: msg })
  }

  return res.status(200).json({
    success:     true,
    reference,
    requiresOtp: data.data?.status === 'send_otp',
    message:     data.data?.display_text || 'Payment prompt sent to your phone.',
  })
}
