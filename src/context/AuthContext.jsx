import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '../lib/apiClient'

const AuthContext = createContext(null)
const SESSION_KEY = 'nys_customer'

function validatePhone(phone) {
  return /^0[2-5][0-9]{8}$/.test(phone.replace(/\s/g, ''))
}

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null) // { id, name, phone, token }
  const [loading,  setLoading]  = useState(true)

  const saveSession = useCallback((session) => {
    setCustomer(session)
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  }, [])

  const signOut = useCallback(() => {
    setCustomer(null)
    localStorage.removeItem(SESSION_KEY)
  }, [])

  // Restore session from localStorage on mount. Sessions saved before server
  // tokens existed are dropped, so those customers sign in once more.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SESSION_KEY))
      if (saved?.token) setCustomer(saved)
      else localStorage.removeItem(SESSION_KEY)
    } catch {}
    setLoading(false)
  }, [])

  // Calls a sign-in action and stores the session it returns
  const authenticate = useCallback(async (payload) => {
    try {
      const result = await api('/api/auth/customer', payload)
      saveSession(result.session)
      return { ...result, data: result.session }
    } catch (err) {
      return { error: err.message }
    }
  }, [saveSession])

  // ── Silent sign-in — called automatically on order payment ──
  // Returns { session, isNew, username, tempPassword } for new customers
  // Returns { session, isNew: false } for returning customers
  const silentSignIn = useCallback(async (name, phone) => {
    const cleanPhone = phone.replace(/\s/g, '')
    if (!validatePhone(cleanPhone)) return null
    const result = await authenticate({ action: 'silent', name, phone: cleanPhone })
    return result.error ? null : result
  }, [authenticate])

  // ── Explicit sign in by phone (for returning customers) ──────
  const signInByPhone = useCallback(async (phone) => {
    const cleanPhone = phone.replace(/\s/g, '')
    if (!validatePhone(cleanPhone)) return { error: 'Enter a valid 10-digit Ghana phone number.' }
    return authenticate({ action: 'phone', phone: cleanPhone })
  }, [authenticate])

  // ── Sign in by username + password ────────────────────────────
  const signInByCredentials = useCallback(async (username, password) => {
    if (!username.trim()) return { error: 'Enter your username.' }
    if (!password)        return { error: 'Enter your password.' }
    return authenticate({ action: 'password', username, password })
  }, [authenticate])

  // ── Explicit sign up ─────────────────────────────────────────
  const signUp = useCallback(async (name, phone) => {
    const cleanPhone = phone.replace(/\s/g, '')
    if (!name.trim())              return { error: 'Please enter your name.' }
    if (!validatePhone(cleanPhone)) return { error: 'Enter a valid 10-digit Ghana phone number.' }
    return authenticate({ action: 'signup', name, phone: cleanPhone })
  }, [authenticate])

  // Updates the signed-in customer's own row; signs out if the token expired
  const saveProfile = useCallback(async (changes) => {
    try {
      return { data: await api('/api/customer/profile', changes, customer.token) }
    } catch (err) {
      if (err.status === 401) signOut()
      return { error: err.message }
    }
  }, [customer, signOut])

  // ── Update password ───────────────────────────────────────────
  const updatePassword = useCallback(async (newPassword) => {
    if (!customer)          return { error: 'Not logged in.' }
    if (!newPassword?.trim()) return { error: 'Password cannot be empty.' }
    const { error } = await saveProfile({ password: newPassword })
    return error ? { error } : { data: true }
  }, [customer, saveProfile])

  const updateProfile = useCallback(async ({ name, avatar_url, contact_phone }) => {
    if (!customer) return { error: 'Not logged in.' }
    const { data, error } = await saveProfile({ name, avatar_url, contact_phone })
    if (error) return { error }

    const session = { ...customer, name: data.name, contact_phone: data.contact_phone ?? null, avatar_url: data.avatar_url ?? customer.avatar_url }
    saveSession(session)
    return { data: session }
  }, [customer, saveProfile, saveSession])

  return (
    <AuthContext.Provider value={{
      customer,
      loading,
      isLoggedIn: !!customer,
      silentSignIn,
      signInByPhone,
      signInByCredentials,
      signUp,
      signOut,
      updateProfile,
      updatePassword,
      validatePhone,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
