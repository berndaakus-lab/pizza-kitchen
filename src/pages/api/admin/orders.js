// POST /api/admin/orders  { from?, to?, branchId? }
// Orders for the dashboard and delivery page. Staff and delivery accounts only
// ever get today's (GMT) orders, limited to their branch if they have one.

import { db } from '../../../lib/server/db'
import { ORDER_COLUMNS } from '../../../lib/server/orders'
import { requireStaff } from '../../../lib/server/session'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const user = await requireStaff(req, res)
  if (!user) return

  let { from, to, branchId } = req.body ?? {}
  if (user.role !== 'admin') {
    const today = new Date().toISOString().split('T')[0]
    from = `${today}T00:00:00Z`
    to   = `${today}T23:59:59Z`
  }

  let query = db.from('orders').select(ORDER_COLUMNS).order('created_at', { ascending: false })
  if (from) query = query.gte('created_at', from)
  if (to)   query = query.lte('created_at', to)
  const branch = user.branch_id || branchId
  if (branch && branch !== 'all') query = query.eq('branch_id', branch)

  const { data, error } = await query
  if (error) return res.status(500).json({ message: error.message })
  return res.status(200).json({ orders: data })
}
