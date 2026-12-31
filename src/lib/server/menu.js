// Every branch has its own category and dish rows. These helpers apply one menu
// change to several branches, matching rows by name.
import { db } from './db'

const same = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase()
// Exact, case-insensitive match with ilike (so % and _ in names aren't wildcards).
const exact = s => String(s).trim().replace(/[\\%_]/g, '\\$&')
const fail = (status, message) => Object.assign(new Error(message), { status })

async function run(query) {
  const { data, error } = await query
  if (error) throw fail(500, error.message)
  return data
}

const allCategories = () =>
  run(db.from('categories').select('id, name, description, branch_id, image, sort_order'))

// The branch's category called like `template`, or a new copy of it.
async function categoryIn(branchId, template, categories) {
  const found = categories.find(c => c.branch_id === branchId && same(c.name, template.name))
  if (found) return found.id
  const made = await run(db.from('categories').insert({
    branch_id:   branchId,
    name:        String(template.name).trim(),
    description: template.description ?? null,
    image:       template.image ?? null,
    sort_order:  template.sort_order ?? 0,
  }).select('id').single())
  categories.push({ ...template, id: made.id, branch_id: branchId })
  return made.id
}

// Add a category to every branch that doesn't have one with that name.
export async function createCategory(row, branchIds) {
  if (!String(row.name ?? '').trim()) throw fail(400, 'Name is required.')
  const categories = await allCategories()
  const rows = branchIds
    .filter(id => !categories.some(c => c.branch_id === id && same(c.name, row.name)))
    .map(branch_id => ({ ...row, branch_id }))
  if (!rows.length) throw fail(409, 'That category already exists.')
  const data = await run(db.from('categories').insert(rows).select('id'))
  return data.map(r => r.id)
}

// Add a dish (id = null) or save an existing one, in every branch in `branchIds`.
// The "home" branch is the edited dish's own, or row.branch_id for a new one.
// Branches that already have the dish are updated but keep their own Available
// switch; the others get it added. Returns the ids of the rows written.
export async function saveDish({ row, id, branchIds }) {
  const original = id
    ? await run(db.from('menu_items').select('id, name, branch_id, category_id').eq('id', id).maybeSingle())
    : null
  if (id && !original) throw fail(404, 'That item no longer exists.')

  const home = original?.branch_id ?? row.branch_id
  if (!String(row.name ?? '').trim()) throw fail(400, 'Name is required.')
  if (!home) throw fail(400, 'Choose a branch.')

  const categories = await allCategories()
  const chosen = categories.find(c => c.id === row.category_id) ?? null
  if (row.category_id && chosen?.branch_id !== home) throw fail(400, 'Choose a category from that branch.')
  const before = original ? categories.find(c => c.id === original.category_id) ?? null : chosen

  const homeRow = { ...row, branch_id: home }
  const ids = []
  if (original) {
    await run(db.from('menu_items').update(homeRow).eq('id', original.id))
    ids.push(original.id)
  } else {
    ids.push((await run(db.from('menu_items').insert(homeRow).select('id').single())).id)
  }

  const matchName = original?.name ?? row.name   // find renamed dishes by their old name
  for (const branchId of new Set(branchIds.filter(b => b && b !== home))) {
    const categoryId = chosen ? await categoryIn(branchId, chosen, categories) : null
    const rows = await run(db.from('menu_items')
      .select('id, category_id')
      .eq('branch_id', branchId)
      .ilike('name', exact(matchName)))
    // The same name can exist in two categories, so the category must match too.
    const matches = rows.filter(r => {
      const name = categories.find(c => c.id === r.category_id)?.name
      return same(name, before?.name) || same(name, chosen?.name)
    })
    const copy = { ...row, branch_id: branchId, category_id: categoryId }
    if (matches.length) {
      const { is_available, ...changes } = copy
      for (const m of matches) {
        await run(db.from('menu_items').update(changes).eq('id', m.id))
        ids.push(m.id)
      }
    } else {
      ids.push((await run(db.from('menu_items').insert(copy).select('id').single())).id)
    }
  }
  return ids
}

// Apply { name?, description?, image? } to a category and to the category of the
// same name in each of `branchIds` (created there if missing).
export async function saveCategory({ id, changes, branchIds }) {
  const categories = await allCategories()
  const category = categories.find(c => c.id === id)
  if (!category) throw fail(404, 'That category no longer exists.')
  const template = { ...category, ...changes, name: category.name }
  const ids = [category.id]
  for (const branchId of new Set(branchIds.filter(b => b && b !== category.branch_id))) {
    ids.push(await categoryIn(branchId, template, categories))
  }
  await run(db.from('categories').update(changes).in('id', ids))
}
