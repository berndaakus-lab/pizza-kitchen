// POST /api/customer/orders
// The signed-in customer's latest 50 orders and their total order count.
// (POST so the service worker never caches the response.)

import { db } from '../../../lib/server/db'
import { ORDER_COLUMNS } from '../../../lib/server/orders'
import { requireCustomer } from '../../../lib/server/session'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const id = requireCustomer(req, res)
  if (!id) return

  const { data: customer } = await db.from('customers').select('phone').eq('id', id).maybeSingle()
  if (!customer) return res.status(401).json({ message: 'Please sign in again.' })

  const { data, count, error } = await db
    .from('orders')
    .select(ORDER_COLUMNS, { count: 'exact' })
    .eq('momo_number', customer.phone)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) return res.status(500).json({ message: 'Could not load orders.' })
  return res.status(200).json({ orders: data, count })
}
