// The only places an order changes to 'paid' or 'failed' from Paystack results.
import { db } from './db'
import { toPaystackAmount } from '../../api/paystack'
import { sendSMS, smsPhone, msgOrderConfirmed, msgOwnerNewOrder } from '../sms'
import { pushAdmins, pushCustomer } from '../push'

// An order can only become paid from these. 'failed' is included because a
// network error while starting a charge can be followed by a real payment.
const UNPAID = ['pending', 'awaiting_payment', 'failed']

// The order this reference was issued for, or null. A reference never pays
// for any other order.
export async function orderForPayment(orderId, reference) {
  if (!orderId || !reference) return null
  const { data, error } = await db.from('orders').select('*').eq('id', orderId).maybeSingle()
  if (error) throw new Error(error.message)
  return data && data.paystack_reference === reference ? data : null
}

// `charge` is Paystack's data object for a successful charge. Returns false if
// it does not cover the order. Safe to call repeatedly: only the call that
// actually flips the order sends the notifications.
export async function markPaid(order, charge) {
  if (charge.currency !== 'GHS' || !(Number(charge.amount) >= toPaystackAmount(order.total_amount))) {
    console.error(`[payments] Order ${order.id}: paid ${charge.amount} ${charge.currency}, total is GHS ${order.total_amount}`)
    return false
  }

  const { data: changed, error } = await db
    .from('orders')
    .update({ status: 'paid', paid_at: new Date().toISOString(), payment_channel: charge.channel })
    .eq('id', order.id)
    .in('status', UNPAID)
    .select('id')
  if (error) throw new Error(error.message)

  if (changed.length) await notifyPaid(order)
  return true
}

// Never turns a paid order back to failed.
export async function markFailed(order, reason) {
  const open = ['pending', 'awaiting_payment']
  const { error } = await db.from('orders').update({
    status:                 'failed',
    payment_failure_reason: String(reason || 'Payment failed').slice(0, 300),
    payment_failed_at:      new Date().toISOString(),
  }).eq('id', order.id).in('status', open)
  if (error) {
    // migrations/add_payment_failure_reason.sql not run yet: still record the failure
    console.warn('[payments] could not save failure reason:', error.message)
    await db.from('orders').update({ status: 'failed' }).eq('id', order.id).in('status', open)
  }
}

async function notifyPaid(order) {
  // Fetch branch separately to avoid FK join issues
  let branch = null
  if (order.branch_id) {
    const { data } = await db.from('branches').select('name, phone, sms_recipients').eq('id', order.branch_id).maybeSingle()
    branch = data
  }

  // Staff alerts: OWNER_PHONES, the branch's extra recipients and its main phone
  const globalPhones = (process.env.OWNER_PHONES || process.env.OWNER_PHONE || '')
    .split(',').map(p => p.trim()).filter(Boolean)
  const branchRecipients = Array.isArray(branch?.sms_recipients)
    ? branch.sms_recipients.filter(p => typeof p === 'string' && p.trim())
    : []
  const branchPhone = branch?.phone ? [branch.phone] : []
  for (const phone of new Set([...globalPhones, ...branchRecipients, ...branchPhone])) {
    sendSMS({ to: phone, message: msgOwnerNewOrder(order, branch) }).catch(() => {})
  }
  sendSMS({ to: smsPhone(order), message: msgOrderConfirmed(order) }).catch(() => {})

  const ref = `#${String(order.id).slice(-6).toUpperCase()}`
  pushAdmins({
    title: '🛍️ New Order!',
    body:  `${order.customer_name} placed order ${ref} — GH₵ ${Number(order.total_amount).toFixed(2)}`,
    url:   '/admin',
    tag:   `new-order-${order.id}`,
  }).catch(() => {})
  pushCustomer(order.id, {
    title: '✅ Order Confirmed!',
    body:  `Your order ${ref} is confirmed. We're cooking now!`,
    url:   '/',
    tag:   `order-confirmed-${order.id}`,
  }).catch(() => {})
}
