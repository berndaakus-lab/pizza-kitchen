// POST /api/auth/customer  { action, name?, phone?, username?, password? }
//   silent   : after an order; finds or creates the account for this phone
//   phone    : sign in with phone number only
//   password : sign in with username and password
//   signup   : create an account
// Returns { session } where session carries the customer's token.

import crypto from 'crypto'
import { db } from '../../../lib/server/db'
import { hashSecret, verifySecret } from '../../../lib/server/secrets'
import { signToken } from '../../../lib/server/session'
import { isThrottled, recordFailure, clearFailures } from '../../../lib/server/throttle'

const TTL = 90 * 24 * 60 * 60
const COLUMNS = 'id, name, phone, contact_phone, avatar_url'

function toSession(c) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    contact_phone: c.contact_phone ?? null,
    avatar_url: c.avatar_url ?? null,
    token: signToken('customer', { cid: c.id }, TTL),
  }
}

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return 'NYS-' + Array.from({ length: 4 }, () => chars[crypto.randomInt(chars.length)]).join('')
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { action } = req.body ?? {}
  const name  = String(req.body?.name ?? '').trim()
  const phone = String(req.body?.phone ?? '').replace(/\s/g, '')
  const error = (status, message) => res.status(status).json({ message })

  if (action === 'password') {
    const username = String(req.body?.username ?? '').trim().toLowerCase()
    const password = String(req.body?.password ?? '')
    if (!username || !password) return error(400, 'Enter your username and password.')
    if (isThrottled(req, username)) return error(429, 'Too many attempts. Wait 15 minutes and try again.')

    const { data } = await db
      .from('customers')
      .select(`${COLUMNS}, password`)
      .eq('username', username)
      .maybeSingle()

    const ok = data && await verifySecret(password, data.password, { table: 'customers', column: 'password', id: data.id })
    if (!ok) {
      recordFailure(req, username)
      return error(401, data ? 'Incorrect password.' : 'Username not found.')
    }
    clearFailures(req, username)
    return res.status(200).json({ session: toSession(data) })
  }

  if (!['silent', 'phone', 'signup'].includes(action)) return error(400, 'Unknown action.')
  if (!/^0[2-5][0-9]{8}$/.test(phone)) return error(400, 'Enter a valid 10-digit Ghana phone number.')

  const { data: existing } = await db.from('customers').select(COLUMNS).eq('phone', phone).maybeSingle()

  if (action === 'phone') {
    if (!existing) return error(404, 'No account found for this number.')
    return res.status(200).json({ session: toSession(existing) })
  }

  if (!name) return error(400, 'Please enter your name.')

  if (existing) {
    if (action === 'signup') return error(409, 'An account with this number already exists. Please sign in.')
    return res.status(200).json({ session: toSession(existing), isNew: false })
  }

  if (action === 'signup') {
    const { data, error: dbErr } = await db.from('customers').insert({ name, phone }).select(COLUMNS).single()
    if (dbErr) return error(500, 'Could not create account. Please try again.')
    return res.status(200).json({ session: toSession(data) })
  }

  // silent: new customer gets a username and a one-time-visible password
  const base = `${name.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '')}${phone.slice(-3)}`
  const tempPassword = generatePassword()
  const password = await hashSecret(tempPassword)

  // Retry with a suffix if the username is already taken
  for (let attempt = 0; attempt < 3; attempt++) {
    const username = attempt === 0 ? base : `${base}${crypto.randomInt(10, 100)}`
    const { data, error: dbErr } = await db
      .from('customers')
      .insert({ name, phone, username, password })
      .select(COLUMNS)
      .single()
    if (!dbErr) return res.status(200).json({ session: toSession(data), isNew: true, username, tempPassword })
    if (dbErr.code !== '23505') break
  }
  return error(500, 'Could not create account.')
}
