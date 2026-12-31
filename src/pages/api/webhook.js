import crypto from 'crypto'
import { orderForPayment, markPaid, markFailed } from '../../lib/server/payments'

// Disable Next.js body parsing — we need raw body for HMAC verification
export const config = { api: { bodyParser: false } }

async function getRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', chunk => chunks.push(chunk))
    req.on('end',  ()    => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function verifySignature(rawBody, signature) {
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex')
  return hash === signature
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed')
  }

  const rawBody  = await getRawBody(req)
  const signature = req.headers['x-paystack-signature']

  if (!verifySignature(rawBody, signature)) {
    console.warn('[webhook] Invalid Paystack signature')
    return res.status(401).send('Unauthorized')
  }

  let event
  try {
    event = JSON.parse(rawBody.toString())
  } catch {
    return res.status(400).send('Invalid JSON')
  }

  const { event: eventType, data } = event

  if (eventType === 'charge.success' || eventType === 'charge.failed') {
    try {
      const order = await orderForPayment(data.metadata?.order_id, data.reference)
      if (!order) {
        // Acknowledge to avoid Paystack retries
        console.error(`[webhook] ${eventType}: no order matches reference ${data.reference}`)
      } else if (eventType === 'charge.success') {
        await markPaid(order, data)
      } else {
        await markFailed(order, data.gateway_response)
      }
    } catch (err) {
      console.error('[webhook] Database error:', err.message)
      return res.status(500).send('DB Error') // Paystack retries
    }
  }

  return res.status(200).send('OK')
}
