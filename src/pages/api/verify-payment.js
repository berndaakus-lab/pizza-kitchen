import axios from 'axios'
import { orderForPayment, markPaid, markFailed } from '../../lib/server/payments'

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

    if (status === 'failed') {
      await markFailed(order)
      const gatewayResponse = paystackRes?.data?.gateway_response ?? ''
      return res.status(200).json({ status: 'failed', reason: gatewayResponse })
    }

    // still pending / pay_offline / charge_attempted — keep waiting
    return res.status(200).json({ status: 'pending', paystackStatus: status })
  } catch (err) {
    console.error('[verify-payment]', err.message)
    return res.status(500).json({ message: 'Verification failed' })
  }
}
