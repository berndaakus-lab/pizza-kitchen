// Signed, stateless session tokens sent as "Authorization: Bearer <token>".
import crypto from 'crypto'
import { db } from './db'

// Derived from the service role key so no extra env var is needed.
// Rotating that key signs everybody out.
function signingKey() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set')
  return crypto.createHmac('sha256', secret).update('session-token-v1').digest()
}

function mac(body) {
  return crypto.createHmac('sha256', signingKey()).update(body).digest('base64url')
}

export function safeEqual(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest()
  const y = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(x, y)
}

// kind: 'staff' | 'customer' | 'order'
export function signToken(kind, claims, ttlSeconds) {
  const payload = { ...claims, kind, exp: Math.floor(Date.now() / 1000) + ttlSeconds }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${mac(body)}`
}

export function readToken(kind, token) {
  const [body, signature] = String(token ?? '').split('.')
  if (!body || !signature || !safeEqual(signature, mac(body))) return null
  try {
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString())
    if (claims.kind !== kind || claims.exp < Date.now() / 1000) return null
    return claims
  } catch {
    return null
  }
}

function bearer(req) {
  return (req.headers.authorization ?? '').replace(/^Bearer /, '')
}

// Returns { id, name, role, branch_id }, or sends 401/403 and returns null.
// The staff row is re-read so disabling or deleting an account takes effect
// immediately. id is null for the master admin from the env vars.
export async function requireStaff(req, res, roles = ['admin', 'staff', 'delivery']) {
  const claims = readToken('staff', bearer(req))
  let user = null

  if (claims?.master) {
    user = { id: null, name: 'Admin', role: 'admin', branch_id: null }
  } else if (claims?.sid) {
    const { data } = await db
      .from('staff')
      .select('id, name, role, is_active, branch_id')
      .eq('id', claims.sid)
      .maybeSingle()
    if (data?.is_active) user = { id: data.id, name: data.name, role: data.role, branch_id: data.branch_id }
  }

  if (!user) { res.status(401).json({ message: 'Please sign in again.' }); return null }
  if (!roles.includes(user.role)) { res.status(403).json({ message: 'Not allowed.' }); return null }
  return user
}

// Returns the customer id, or sends 401 and returns null.
export function requireCustomer(req, res) {
  const claims = readToken('customer', bearer(req))
  if (!claims?.cid) { res.status(401).json({ message: 'Please sign in again.' }); return null }
  return claims.cid
}
