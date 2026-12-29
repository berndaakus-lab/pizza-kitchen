// Browser-side helpers for calling our API routes.

export async function api(url, body, token) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  const headers = {}
  if (!isForm) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const res  = await fetch(url, { method: 'POST', headers, body: isForm ? body : JSON.stringify(body ?? {}) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const error = new Error(data.message || 'Request failed.')
    error.status = res.status
    throw error
  }
  return data
}

// Staff session for /admin and /delivery. Kept in memory only, so a reload
// signs out, as before.
let staffToken = null
let onExpired = null

export function setStaffSession(token) {
  staffToken = token
}

// Called when the server rejects the token (expired or account disabled)
export function setStaffSessionExpiry(handler) {
  onExpired = handler
}

export async function staffApi(url, body) {
  try {
    return await api(url, body, staffToken)
  } catch (err) {
    if (err.status === 401) onExpired?.()
    throw err
  }
}
