import axios from 'axios'
import { orderForPayment, markPaid, markFailed } from '../../lib/server/payments'

// Same value as MIN_APPROVAL_SECONDS in pages/checkout.jsx
const MIN_APPROVAL_SECONDS = 120

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' })

  const { reference, orderId } = req.query
  if (!reference || !orderId) return res.status(400).json({ message: 'Missing reference or orderId' })

  try {
    const order = await orderForPayment(orderId, reference)
    if (!order) return res.status(404).json({ message: 'No such payment for this order.' })

    const { data: paystackRes } = await axios.get(
      `https://api.paystack.co/charge/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
    )

    const status = paystackRes?.data?.status // 'success' | 'failed' | 'pending' | 'pay_offline'

    if (status === 'success') {
      if (await markPaid(order, paystackRes.data)) return res.status(200).json({ status: 'paid' })
      return res.status(200).json({ status: 'failed', reason: 'amount_mismatch' })
    }

    // Give the customer at least 2 minutes to approve (from the prompt, or from
    // entering the OTP) before calling it failed. `waited` comes from the page.
    const waited = Number(req.query.waited) || 0
    if (status === 'failed' && req.query.waited !== undefined && waited < MIN_APPROVAL_SECONDS) {
      return res.status(200).json({ status: 'pending', paystackStatus: status })
    }

    if (status === 'failed') {
      const gatewayResponse = paystackRes?.data?.gateway_response ?? ''
      await markFailed(order, gatewayResponse)
      return res.status(200).json({ status: 'failed', reason: gatewayResponse })
    }

    // still pending / pay_offline / charge_attempted — keep waiting.
    // send_otp: Paystack wants a code before it sends the prompt.
    return res.status(200).json({ status: 'pending', paystackStatus: status, requiresOtp: status === 'send_otp' })
  } catch (err) {
    // Paystack has no charge with this reference (the payment never started)
    if (err.response?.status === 404 || /not found/i.test(err.response?.data?.message || '')) {
      return res.status(200).json({ status: 'not_found' })
    }
    console.error('[verify-payment]', err.message)
    return res.status(500).json({ message: 'Verification failed' })
  }
}
