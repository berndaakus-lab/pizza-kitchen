// POST /api/admin/manage  { resource, action, id?, values? }
// Admin-only create/update/delete. Only the listed columns can be written.

import { db } from '../../../lib/server/db'
import { hashSecret } from '../../../lib/server/secrets'
import { requireStaff } from '../../../lib/server/session'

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

const same = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase()

async function createMenu(table, row, categoryName) {
  const failed = (error) => ({ status: 500, message: error.message })
  if (!String(row.name ?? '').trim()) return { status: 400, message: 'Name is required.' }
  if (!row.branch_id) return { status: 400, message: 'Choose a branch.' }

  let branchIds = [row.branch_id]
  if (row.branch_id === 'all') {
    const { data, error } = await db.from('branches').select('id')
    if (error) return failed(error)
    branchIds = data.map(b => b.id)
    if (!branchIds.length) return { status: 400, message: 'Create a branch first.' }
  }

  const { data: existing, error: readError } = await db.from('categories').select('id, name, branch_id')
  if (readError) return failed(readError)
  const find = (branchId, name) => existing.find(c => c.branch_id === branchId && same(c.name, name))

  let rows
  if (table === 'categories') {
    rows = branchIds.filter(id => !find(id, row.name)).map(branch_id => ({ ...row, branch_id }))
    if (!rows.length) return { status: 409, message: 'That category already exists.' }
  } else {
    rows = []
    for (const branch_id of branchIds) {
      const item = { ...row, branch_id }
      // Each branch has its own categories, so match by name and add any missing one
      if (row.branch_id === 'all') {
        if (!String(categoryName ?? '').trim()) return { status: 400, message: 'Choose a category.' }
        let category = find(branch_id, categoryName)
        if (!category) {
          const { data, error } = await db.from('categories')
            .insert({ name: String(categoryName).trim(), branch_id }).select('id').single()
          if (error) return failed(error)
          category = data
        }
        item.category_id = category.id
      }
      rows.push(item)
    }
  }

  const { data, error } = await db.from(table).insert(rows).select('id')
  if (error) return failed(error)
  return { status: 200, ok: true, id: data[0].id, ids: data.map(r => r.id) }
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

  // "all" on create means one copy per branch, so each branch can still set
  // its own price and stock.
  if (action === 'create' && (table === 'menu_items' || table === 'categories')) {
    const { status, ...body } = await createMenu(table, row, values?.category_name)
    return res.status(status).json(body)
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
