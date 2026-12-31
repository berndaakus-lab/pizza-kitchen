// POST /api/admin/update-category  { categoryId, name?, description?, image?, branchIds? }
// Updates a category's name, description, or image URL.
// Admin only. Service role required — categories have no write RLS.

import { requireStaff } from '../../../lib/server/session'
import { saveCategory } from '../../../lib/server/menu'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  if (!(await requireStaff(req, res, ['admin']))) return

  const { categoryId, image, name, description, branchIds } = req.body ?? {}
  if (!categoryId) return res.status(400).json({ message: 'Missing categoryId' })

  const updates = {}
  if (image       !== undefined) updates.image       = image
  if (name        !== undefined) updates.name        = name.trim() || undefined
  if (description !== undefined) updates.description = description.trim() || null

  if (Object.keys(updates).length === 0)
    return res.status(400).json({ message: 'Nothing to update' })

  // Branches ticked in the admin get the same change (matched by category name)
  try {
    await saveCategory({ id: categoryId, changes: updates, branchIds: Array.isArray(branchIds) ? branchIds : [] })
  } catch (err) {
    console.error('[admin/update-category]', err.message)
    return res.status(err.status ?? 500).json({ message: err.message })
  }

  return res.status(200).json({ ok: true })
}
