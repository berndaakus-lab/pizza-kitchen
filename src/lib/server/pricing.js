// Prices a cart from the menu. Nothing the browser says about money is trusted.
import { db } from './db'

export async function priceCart(cart, branchId) {
  const fail = (message) => ({ error: message })
  if (!Array.isArray(cart) || !cart.length || cart.length > 100 || !branchId) {
    return fail('Missing or invalid order details.')
  }

  const ids = [...new Set(cart.map(i => String(i?.id ?? '')))]
  const { data: menu, error } = await db
    .from('menu_items')
    .select('id, name, price, image, branch_id, is_available, wait_time_minutes')
    .in('id', ids)
  if (error) return fail('Could not check menu prices. Please try again.')

  const items = []
  let pesewas = 0
  let waitMinutes = 0
  for (const line of cart) {
    const item = menu.find(m => m.id === line?.id)
    const quantity = Number(line?.quantity)
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) return fail('Invalid quantity.')
    if (!item || item.branch_id !== branchId) {
      return fail('An item in your cart is no longer on the menu. Please refresh and try again.')
    }
    if (!item.is_available) return fail(`${item.name} is out of stock. Please remove it and try again.`)

    const price = Number(item.price)
    pesewas += Math.round(price * 100) * quantity
    waitMinutes = Math.max(waitMinutes, item.wait_time_minutes ?? 30)
    items.push({ id: item.id, name: item.name, price, image: item.image, quantity, wait_time_minutes: item.wait_time_minutes })
  }

  return { items, total: pesewas / 100, waitMinutes }
}
