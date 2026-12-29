// POST /api/admin/data  { resource }
// Reads that the public key is no longer allowed to make.

import { db } from '../../../lib/server/db'
import { requireStaff } from '../../../lib/server/session'

const BRANCH_COLUMNS = 'id, name, slug, address, phone, whatsapp, delivery_locations, sms_recipients, business_hours, is_active, sort_order'

const RESOURCES = {
  branches: {
    roles: ['admin', 'staff', 'delivery'],
    query: () => db.from('branches').select(BRANCH_COLUMNS).order('sort_order'),
  },
  staff: {
    roles: ['admin'],
    // Never select pin
    query: () => db.from('staff')
      .select('id, name, username, role, is_active, branch_id, created_at, branches(name)')
      .order('created_at', { ascending: false }),
  },
  reviews: {
    roles: ['admin'],
    query: () => db.from('reviews')
      .select('id, customer_name, rating, comment, is_approved, created_at')
      .order('created_at', { ascending: false }),
  },
  promos: {
    roles: ['admin'],
    query: () => db.from('promos').select('*').order('created_at', { ascending: false }),
  },
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const resource = RESOURCES[req.body?.resource]
  if (!resource) return res.status(400).json({ message: 'Unknown resource.' })
  if (!(await requireStaff(req, res, resource.roles))) return

  const { data, error } = await resource.query()
  if (error) return res.status(500).json({ message: error.message })
  return res.status(200).json({ data })
}
