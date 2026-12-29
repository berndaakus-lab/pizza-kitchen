// POST /api/auth/staff-login  { username, pin }
// Login for /admin and /delivery. Returns { token, user }.

import { db } from '../../../lib/server/db'
import { verifySecret } from '../../../lib/server/secrets'
import { signToken, safeEqual } from '../../../lib/server/session'
import { isThrottled, recordFailure, clearFailures } from '../../../lib/server/throttle'

const TTL = 12 * 60 * 60

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const username = String(req.body?.username ?? '').trim().toLowerCase()
  const pin      = String(req.body?.pin ?? '')
  if (!username || !pin) return res.status(400).json({ message: 'Enter your username and PIN.' })
  if (isThrottled(req, username)) {
    return res.status(429).json({ message: 'Too many attempts. Wait 15 minutes and try again.' })
  }

  const fail = (message) => {
    recordFailure(req, username)
    return res.status(401).json({ message })
  }
  const succeed = (claims, user) => {
    clearFailures(req, username)
    return res.status(200).json({ token: signToken('staff', claims, TTL), user })
  }

  // Master admin, configured in server-only env vars
  if (username === (process.env.ADMIN_USERNAME || 'admin').toLowerCase()) {
    if (!process.env.ADMIN_PIN) {
      return res.status(500).json({ message: 'ADMIN_PIN is not set on the server.' })
    }
    if (!safeEqual(pin, process.env.ADMIN_PIN)) return fail('Wrong PIN. Try again.')
    return succeed({ master: true }, { id: null, role: 'admin', name: 'Admin', branch_id: null })
  }

  const { data } = await db
    .from('staff')
    .select('id, name, pin, role, is_active, branch_id')
    .eq('username', username)
    .maybeSingle()

  if (!data) return fail('Account not found.')
  if (!(await verifySecret(pin, data.pin, { table: 'staff', column: 'pin', id: data.id }))) {
    return fail('Wrong PIN. Try again.')
  }
  if (!data.is_active) return res.status(403).json({ message: 'Account is disabled. Contact admin.' })

  return succeed(
    { sid: data.id },
    { id: data.id, role: data.role, name: data.name, branch_id: data.branch_id ?? null }
  )
}
