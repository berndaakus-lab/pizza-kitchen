// POST /api/orders/get  { orderToken }
// Lets whoever placed an order read it back after payment.

import { db } from '../../../lib/server/db'
import { ORDER_COLUMNS } from '../../../lib/server/orders'
import { readToken } from '../../../lib/server/session'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const claims = readToken('order', req.body?.orderToken)
  if (!claims) return res.status(401).json({ message: 'Invalid order token.' })

  const { data, error } = await db.from('orders').select(ORDER_COLUMNS).eq('id', claims.oid).single()
  if (error) return res.status(404).json({ message: 'Order not found.' })
  return res.status(200).json({ order: data })
}
