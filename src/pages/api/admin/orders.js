// POST /api/admin/orders  { from?, to?, before?, branchId? }
// Orders for the dashboard and delivery page. `to` is inclusive, `before` is
// exclusive. Staff and delivery accounts only ever get today's (GMT) orders,
// limited to their branch if they have one.

import { db } from '../../../lib/server/db'
import { ORDER_COLUMNS } from '../../../lib/server/orders'
import { requireStaff } from '../../../lib/server/session'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const user = await requireStaff(req, res)
  if (!user) return

  let { from, to, before, branchId } = req.body ?? {}
  if (user.role !== 'admin') {
    const today = new Date().toISOString().split('T')[0]
    from   = `${today}T00:00:00Z`
    to     = `${today}T23:59:59.999Z`
    before = null
  }
  const branch = user.branch_id || branchId

  // The database returns a limited number of rows at a time, so read page by page.
  async function read(columns) {
    const all = []
    while (true) {
      let query = db.from('orders').select(columns)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(all.length, all.length + 999)
      if (from) query = query.gte('created_at', from)
      if (to) query = query.lte('created_at', to)
      if (before) query = query.lt('created_at', before)
      if (branch && branch !== 'all') query = query.eq('branch_id', branch)
      const { data, error } = await query
      if (error) return { error }
      if (!data.length) return { data: all }
      all.push(...data)
    }
  }

  let result = await read(`${ORDER_COLUMNS}, payment_failure_reason`)
  // migrations/add_payment_failure_reason.sql not run yet
  if (result.error?.message?.includes('payment_failure_reason')) result = await read(ORDER_COLUMNS)

  if (result.error) return res.status(500).json({ message: result.error.message })
  return res.status(200).json({ orders: result.data })
}
