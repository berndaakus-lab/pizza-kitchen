// POST /api/customer/profile  { name?, avatar_url?, contact_phone?, password? }
// Updates the signed-in customer's own row.

import { db } from '../../../lib/server/db'
import { hashSecret } from '../../../lib/server/secrets'
import { requireCustomer } from '../../../lib/server/session'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const id = requireCustomer(req, res)
  if (!id) return

  const { name, avatar_url, contact_phone, password } = req.body ?? {}
  const updates = {}
  if (name !== undefined) {
    if (!String(name).trim()) return res.status(400).json({ message: 'Name cannot be empty.' })
    updates.name = String(name).trim()
  }
  if (avatar_url !== undefined) updates.avatar_url = avatar_url
  if (contact_phone !== undefined) {
    updates.contact_phone = contact_phone ? String(contact_phone).replace(/\s/g, '') : null
  }
  if (password !== undefined) {
    if (String(password).trim().length < 4) {
      return res.status(400).json({ message: 'Password must be at least 4 characters.' })
    }
    updates.password = await hashSecret(String(password).trim())
  }
  if (!Object.keys(updates).length) return res.status(400).json({ message: 'Nothing to update.' })

  const { data, error } = await db
    .from('customers')
    .update(updates)
    .eq('id', id)
    .select('name, contact_phone, avatar_url')
    .single()

  if (error) return res.status(500).json({ message: 'Could not update profile.' })
  return res.status(200).json(data)
}
