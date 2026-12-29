// Slows down PIN and password guessing. Counts live in memory, so on
// serverless hosting the limit is per running instance, not global.
const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 10
const failures = new Map()

function clientKey(req, name) {
  const ip = String(req.headers['x-forwarded-for'] ?? req.socket?.remoteAddress ?? '').split(',')[0].trim()
  return `${ip}|${name}`
}

export function isThrottled(req, name) {
  const entry = failures.get(clientKey(req, name))
  return !!entry && entry.count >= MAX_FAILURES && Date.now() - entry.since < WINDOW_MS
}

export function recordFailure(req, name) {
  const key = clientKey(req, name)
  const entry = failures.get(key)
  if (!entry || Date.now() - entry.since >= WINDOW_MS) failures.set(key, { count: 1, since: Date.now() })
  else entry.count++
}

export function clearFailures(req, name) {
  failures.delete(clientKey(req, name))
}

// Counts every call: true for the first `max` calls per key in the window.
const uses = new Map()

export function allow(key, max) {
  const entry = uses.get(key)
  if (!entry || Date.now() - entry.since >= WINDOW_MS) {
    uses.set(key, { count: 1, since: Date.now() })
    return true
  }
  return ++entry.count <= max
}

export function clientIp(req) {
  return String(req.headers['x-forwarded-for'] ?? req.socket?.remoteAddress ?? '').split(',')[0].trim()
}
