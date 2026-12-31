// POST /api/admin/manage  { resource, action, id?, values? }
// Admin-only create/update/delete. Only the listed columns can be written.

import { db } from '../../../lib/server/db'
import { hashSecret } from '../../../lib/server/secrets'
import { requireStaff } from '../../../lib/server/session'
import { saveDish, createCategory } from '../../../lib/server/menu'

const RESOURCES = {
  staff: {
    actions: ['create', 'update', 'delete'],
    columns: ['name', 'username', 'pin', 'role', 'is_active', 'branch_id'],
  },
  branches: {
    actions: ['create', 'update', 'delete'],
    columns: ['name', 'slug', 'address', 'phone', 'whatsapp', 'delivery_locations', 'sms_recipients', 'business_hours', 'is_active', 'sort_order'],
  },
  menu_items: {
    actions: ['create', 'update', 'delete'],
    columns: ['name', 'description', 'price', 'image', 'is_available', 'is_popular', 'sort_order', 'category_id', 'branch_id', 'wait_time_minutes'],
  },
  categories: {
    actions: ['create', 'delete'],
    columns: ['name', 'description', 'sort_order', 'branch_id'],
  },
  promos: {
    actions: ['create', 'update', 'delete'],
    columns: ['title', 'subtitle', 'code', 'image', 'active', 'ends_at'],
  },
  reviews: {
    actions: ['update', 'delete'],
    columns: ['is_approved'],
  },
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  if (!(await requireStaff(req, res, ['admin']))) return

  const { resource: table, action, id, values } = req.body ?? {}
  const resource = Object.hasOwn(RESOURCES, table) ? RESOURCES[table] : null
  if (!resource || !resource.actions.includes(action)) return res.status(400).json({ message: 'Not supported.' })
  if (action !== 'create' && !id) return res.status(400).json({ message: 'Missing id.' })

  const row = {}
  for (const column of resource.columns) {
    if (values?.[column] !== undefined) row[column] = values[column]
  }
  if (table === 'staff' && row.pin !== undefined) {
    if (row.pin) row.pin = await hashSecret(row.pin)
    else delete row.pin // blank on edit keeps the current PIN
  }

  // Menu changes can apply to several branches at once
  const wantsBranches = Array.isArray(values?.branch_ids) && values.branch_ids.length > 0
  const isDishSave = table === 'menu_items' && (action === 'create' || (action === 'update' && wantsBranches))
  if (isDishSave || (table === 'categories' && action === 'create')) {
    const branchIds = wantsBranches ? values.branch_ids : [row.branch_id].filter(Boolean)
    if (!branchIds.length) return res.status(400).json({ message: 'Choose a branch.' })
    try {
      const ids = table === 'categories'
        ? await createCategory(row, branchIds)
        : await saveDish({ row, id: action === 'update' ? id : null, branchIds })
      return res.status(200).json({ ok: true, id: ids[0], ids })
    } catch (err) {
      return res.status(err.status ?? 500).json({ message: err.message })
    }
  }

  let result
  if (action === 'create') {
    result = await db.from(table).insert(row).select('id').single()
  } else if (action === 'update') {
    result = await db.from(table).update(row).eq('id', id)
  } else {
    // A category takes its menu items with it
    if (table === 'categories') {
      const { error } = await db.from('menu_items').delete().eq('category_id', id)
      if (error) return res.status(500).json({ message: error.message })
    }
    result = await db.from(table).delete().eq('id', id)
  }

  if (result.error?.code === '23505') {
    return res.status(409).json({ message: table === 'staff' ? 'That username is already taken.' : 'That name or link is already in use.' })
  }
  if (result.error) return res.status(500).json({ message: result.error.message })
  return res.status(200).json({ ok: true, id: result.data?.id ?? id })
}
