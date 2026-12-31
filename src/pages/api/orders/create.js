// POST /api/orders/create
// Places an order. It always starts as 'pending'; only the payment routes can
// mark it paid. Items, total and prep time come from the menu, not the browser.
// Returns { order, orderToken }.

import { db } from '../../../lib/server/db'
import { ORDER_COLUMNS } from '../../../lib/server/orders'
import { signToken } from '../../../lib/server/session'
import { priceCart } from '../../../lib/server/pricing'
import { isOpen, openHoursToday } from '../../../lib/businessHours'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const b = req.body ?? {}
  const name     = String(b.customer_name ?? '').trim()
  const location = String(b.delivery_location ?? '').trim()
  const momo     = String(b.momo_number ?? '').replace(/\s/g, '')

  if (!name || !location || momo.length !== 10) {
    return res.status(400).json({ message: 'Missing or invalid order details.' })
  }

  // Enforced here too: a cart filled before closing time can't be paid for after it
  const { data: branch } = await db.from('branches').select('business_hours').eq('id', b.branch_id).maybeSingle()
  if (branch && !isOpen(branch.business_hours)) {
    const hours = openHoursToday(branch.business_hours)
    return res.status(403).json({ message: `Sorry, we're closed right now${hours ? ` (today's hours: ${hours})` : ''}. Please order during working hours.` })
  }

  const cart = await priceCart(b.items, b.branch_id)
  if (cart.error) return res.status(400).json({ message: cart.error })
  // Never charge a different amount from the one the customer was shown
  if (Math.round(Number(b.total_amount) * 100) !== Math.round(cart.total * 100)) {
    return res.status(409).json({ message: 'Prices have changed. Please refresh the page and add your items again.' })
  }

  const { data: order, error } = await db
    .from('orders')
    .insert({
      customer_name:     name,
      delivery_location: location,
      momo_number:       momo,
      contact_phone:     b.contact_phone ? String(b.contact_phone) : momo,
      items:             cart.items,
      total_amount:      cart.total,
      status:            'pending',
      branch_id:         b.branch_id,
      notes:             String(b.notes ?? '').trim() || null,
      wait_time_minutes: cart.waitMinutes,
    })
    .select(ORDER_COLUMNS)
    .single()

  if (error) {
    console.error('[orders/create]', error.message)
    return res.status(500).json({ message: 'Could not place order. Please try again.' })
  }

  return res.status(200).json({ order, orderToken: signToken('order', { oid: order.id }, 24 * 60 * 60) })
}
