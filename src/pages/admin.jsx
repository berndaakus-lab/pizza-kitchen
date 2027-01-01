import Head from 'next/head'
import Link from 'next/link'
import { useState, useEffect, useCallback, useRef } from 'react'
import * as XLSX from 'xlsx'
import { supabase } from '../lib/supabase'
import { api, staffApi, setStaffSession, setStaffSessionExpiry } from '../lib/apiClient'
import { useAdminPush } from '../hooks/usePush'
import {
  ShoppingBag, Clock, XCircle,
  TrendingUp, RefreshCw, LogOut, Eye,
  Star, CheckCircle2, Trash2, MessageSquare,
  UtensilsCrossed, Plus, Pencil, ChevronLeft, ChevronRight, X, ToggleLeft, ToggleRight,
  Users, ShieldCheck, ShieldOff, Download, FileSpreadsheet, CalendarDays, Calendar, Tag, MapPin
} from 'lucide-react'

const STATUS_STYLES = {
  paid:             'bg-blue-50 text-blue-700',
  preparing:        'bg-brand-cream text-brand-primary',
  ready:            'bg-green-100 text-green-700',
  delivered:        'bg-brand-muted text-brand-text-subtle',
  failed:           'bg-red-100 text-brand-error',
  cancelled:        'bg-red-100 text-brand-error',
  pending:          'bg-yellow-100 text-yellow-700',
  awaiting_payment: 'bg-yellow-100 text-yellow-700',
}

const STATUS_LABELS = {
  paid:             '✅ Paid',
  preparing:        '👨‍🍳 Preparing',
  ready:            '📦 Ready',
  delivered:        '🛵 Delivered',
  failed:           '❌ Failed',
  cancelled:        '🚫 Cancelled',
  pending:          '⏳ Pending',
  awaiting_payment: '⏳ Awaiting Payment',
}

function formatGHS(amount) {
  return `GH₵ ${Number(amount).toFixed(2)}`
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('en-GH', { hour: '2-digit', minute: '2-digit' })
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-GH', { weekday: 'short', day: 'numeric', month: 'short' })
}

// ── Export helpers ────────────────────────────────────────────
// Order times are stored in UTC, which is Ghana time (GMT). The end is exclusive:
// the minute after the chosen one, so orders late in that minute are included.
const exportStart = (date, time) => `${date}T${time || '00:00'}:00Z`
const exportEnd = (date, time) =>
  new Date(new Date(`${date}T${time || '23:59'}:00Z`).getTime() + 60000).toISOString()

function ordersToRows(orders, branches = []) {
  return orders.map(o => ({
    'Order ID':      `#${String(o.id).slice(-6).toUpperCase()}`,
    'Date':          new Date(o.created_at).toLocaleDateString('en-GH'),
    'Time':          new Date(o.created_at).toLocaleTimeString('en-GH', { hour: '2-digit', minute: '2-digit' }),
    'Customer':      o.customer_name,
    'Location':      o.delivery_location,
    'MoMo Number':   o.momo_number,
    'Items':         (o.items ?? []).map(i => `${i.quantity}x ${i.name}`).join(', '),
    'Total (GH₵)':   Number(o.total_amount).toFixed(2),
    'Status':        o.status,
    'Channel':       o.payment_channel ?? '',
    'Payment Problem': o.payment_failure_reason ?? '',
    'Branch':        branches.find(b => b.id === o.branch_id)?.name ?? '',
    'Delivered By':  o.delivered_by ?? '',
    'Delivered At':  o.delivered_at ? new Date(o.delivered_at).toLocaleTimeString('en-GH', { hour: '2-digit', minute: '2-digit' }) : '',
    'Actioned By':   o.actioned_by ?? '',
    'Actioned At':   o.actioned_at ? new Date(o.actioned_at).toLocaleTimeString('en-GH', { hour: '2-digit', minute: '2-digit' }) : '',
    'Notes':         o.notes ?? '',
  }))
}

function downloadExcel(rows, filename) {
  const ws = XLSX.utils.json_to_sheet(rows)
  // Auto column widths
  const colWidths = Object.keys(rows[0] ?? {}).map(k => ({
    wch: Math.max(k.length, ...rows.map(r => String(r[k] ?? '').length), 10)
  }))
  ws['!cols'] = colWidths
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Orders')
  XLSX.writeFile(wb, filename)
}

// Admin-only create/update/delete, via the server
function manage(resource, action, id, values) {
  return staffApi('/api/admin/manage', { resource, action, id, values })
}

// For one-click actions that have no form to show an error in
function manageOrAlert(...args) {
  return manage(...args).catch(err => alert(err.message))
}

// ── Login Screen ──────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('')
  const [pin,      setPin]      = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { token, user } = await api('/api/auth/staff-login', { username, pin })
      setStaffSession(token)
      onLogin(user)
    } catch (err) {
      setError(err.message)
      setPin('')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-brand-cream flex items-center justify-center px-6">
      <div className="bg-white rounded-3xl p-8 w-full max-w-xs shadow-xl text-center">
        <img src="/logo.png" alt="New York Shawarma" className="w-14 h-14 object-contain mx-auto mb-4" />
        <h1 className="text-xl font-extrabold text-brand-dark mb-1">Kitchen Staff Login</h1>
        <p className="text-xs text-gray-400 mb-6">New York Shawarma · Staff &amp; Admin</p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="Username"
            autoCapitalize="none"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-center font-bold text-sm outline-none focus:border-brand-primary transition-colors"
            autoFocus
            required
          />
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={e => setPin(e.target.value)}
            placeholder="PIN"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-center text-2xl tracking-widest font-bold outline-none focus:border-brand-primary transition-colors"
            required
          />
          {error && <p className="text-red-500 text-sm font-semibold">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-primary text-white font-extrabold rounded-xl py-3 active:bg-brand-dark disabled:opacity-60 transition-colors"
          >
            {loading ? 'Checking…' : 'Enter'}
          </button>
        </form>

        <Link
          href="/"
          className="block mt-5 text-xs text-gray-400 hover:text-gray-600 transition-colors text-center"
        >
          ← Back to Menu
        </Link>
      </div>
    </div>
  )
}

// ── Stat Card ─────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, color = 'orange' }) {
  const colors = {
    orange: 'bg-brand-cream text-brand-primary',
    green:  'bg-green-50 text-green-600',
    blue:   'bg-blue-50 text-blue-600',
    red:    'bg-red-50 text-red-500',
  }
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-brand-muted">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${colors[color]}`}>
        {icon}
      </div>
      <p className="text-2xl font-extrabold text-brand-dark leading-tight">{value}</p>
      <p className="text-xs font-semibold text-gray-500 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

// ── Branch tick boxes ─────────────────────────────────────────
// `locked` is the branch being edited: always ticked.
function BranchPicker({ branches, selected, locked, onChange }) {
  const all = branches.every(b => selected.includes(b.id))
  const toggle = id => onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id])
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-2 text-sm font-extrabold">
        <input type="checkbox" checked={all} onChange={() => onChange(all ? (locked ? [locked] : []) : branches.map(b => b.id))} />
        All branches
      </label>
      {branches.map(b => (
        <label key={b.id} className="flex items-center gap-2 text-sm font-semibold pl-4">
          <input type="checkbox" checked={selected.includes(b.id)} disabled={b.id === locked} onChange={() => toggle(b.id)} />
          {b.name}
        </label>
      ))}
    </div>
  )
}

// ── Category Manager (image + name + description) ─────────────
function CategoryImageManager({ categories, allCategories, branches, onUpdate }) {
  const [newName,   setNewName]   = useState('')
  const [newPicked, setNewPicked] = useState(null) // null = every branch
  const [also,      setAlso]      = useState({}) // { [id]: [other branches that get the same change] }
  const newBranchIds = newPicked ?? branches.map(b => b.id)
  // Until changed by hand: every branch that has a category of this name
  const sameName = cat => allCategories
    .filter(c => c.branch_id !== cat.branch_id && c.name.trim().toLowerCase() === cat.name.trim().toLowerCase())
    .map(c => c.branch_id)
  const targets = cat => [...new Set([cat.branch_id, ...(also[cat.id] ?? sameName(cat))])]
  const [adding,    setAdding]    = useState(false)
  const [addError,  setAddError]  = useState('')

  async function handleAddCategory(e) {
    e.preventDefault()
    if (!newName.trim()) return
    setAdding(true)
    setAddError('')
    try {
      const branch_ids = branches.length > 1 ? newBranchIds : [branches[0]?.id]
      await manage('categories', 'create', undefined, { name: newName.trim(), branch_ids })
      setNewName('')
      onUpdate()
    } catch (err) {
      setAddError(err.message)
    }
    setAdding(false)
  }

  const [open,      setOpen]      = useState(false)
  const [uploading, setUploading] = useState({}) // { [id]: bool }
  const [previews,  setPreviews]  = useState({}) // { [id]: localObjectURL }
  const [imgErrors, setImgErrors] = useState({}) // { [id]: string }
  const [editing,   setEditing]   = useState(null) // cat being text-edited
  const [saving,    setSaving]    = useState(false)
  const [deleting,  setDeleting]  = useState({}) // { [id]: bool }

  async function handleDeleteCategory(cat) {
    const confirmed = window.confirm(
      `Delete "${cat.name}"?\n\nThis will also permanently delete ALL menu items in this category. This cannot be undone.`
    )
    if (!confirmed) return
    setDeleting(p => ({ ...p, [cat.id]: true }))
    try {
      // The server deletes the category's menu items too
      await manage('categories', 'delete', cat.id)
      onUpdate()
    } catch (err) {
      alert('Delete failed: ' + (err.message || err))
    } finally {
      setDeleting(p => ({ ...p, [cat.id]: false }))
    }
  }

  async function handleFileChange(cat, e) {
    const file = e.target.files?.[0]
    if (!file) return
    const localUrl = URL.createObjectURL(file)
    setPreviews(p => ({ ...p, [cat.id]: localUrl }))
    setImgErrors(p => ({ ...p, [cat.id]: '' }))
    setUploading(p => ({ ...p, [cat.id]: true }))
    try {
      const form = new FormData()
      form.append('categoryId', cat.id)
      form.append('file', file)
      const data = await staffApi('/api/admin/upload-category-image', form)
      if (targets(cat).length > 1) {
        await staffApi('/api/admin/update-category', { categoryId: cat.id, image: data.imageUrl, branchIds: targets(cat) })
      }
      onUpdate()
    } catch (err) {
      setImgErrors(p => ({ ...p, [cat.id]: err.message }))
      setPreviews(p => { const n = { ...p }; delete n[cat.id]; return n })
    } finally {
      setUploading(p => ({ ...p, [cat.id]: false }))
      e.target.value = ''
    }
  }

  async function saveTextEdits() {
    if (!editing) return
    setSaving(true)
    try {
      await staffApi('/api/admin/update-category', {
        categoryId:  editing.id,
        name:        editing.name,
        description: editing.description,
        branchIds:   targets(categories.find(c => c.id === editing.id)),
      })
      onUpdate()
      setEditing(null)
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-brand-muted overflow-hidden">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-bold text-brand-dark"
      >
        <span>🗂️ Manage Categories</span>
        <span className="text-gray-400 text-xs font-normal">{open ? 'hide' : 'manage'}</span>
      </button>

      {open && (
        <div className="border-t border-brand-muted divide-y divide-brand-muted">
          <form onSubmit={handleAddCategory} className="px-4 py-3 space-y-2">
            <div className="flex gap-2 flex-wrap">
              <input
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="New category, e.g. Drinks"
                aria-label="New category name"
                className="flex-1 min-w-[140px] border border-gray-200 rounded-lg px-3 py-2 text-sm font-semibold outline-none focus:border-brand-primary bg-white"
              />
              <button type="submit" disabled={adding || !newName.trim() || (branches.length > 1 && !newBranchIds.length)} className="text-xs font-bold bg-brand-primary text-white rounded-lg px-4 py-2 disabled:opacity-50">
                {adding ? 'Adding…' : 'Add'}
              </button>
            </div>
            {branches.length > 1 && (
              <BranchPicker branches={branches} selected={newBranchIds} onChange={setNewPicked} />
            )}
            {addError && <p className="text-red-500 text-[11px]">{addError}</p>}
          </form>
          {categories.map(cat => {
            const preview = previews[cat.id]
            const imgSrc  = preview || cat.image
            const busy    = uploading[cat.id]
            const isEditing = editing?.id === cat.id

            return (
              <div key={cat.id} className="px-4 py-3 space-y-2">
                <div className="flex items-center gap-3">
                  {/* Image thumbnail + upload */}
                  <div className="relative w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-brand-cream">
                    {imgSrc ? (
                      <img src={imgSrc} alt={cat.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl">🍽️</div>
                    )}
                    {busy && (
                      <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                        <span className="text-brand-primary text-xs font-bold animate-pulse">…</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-brand-dark truncate">
                      {cat.name}
                      {branches.length > 1 && (
                        <span className="font-normal text-gray-400"> · {branches.find(b => b.id === cat.branch_id)?.name}</span>
                      )}
                    </p>
                    {cat.description && !isEditing && (
                      <p className="text-[11px] text-gray-400 truncate mt-0.5">{cat.description}</p>
                    )}
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <label className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${busy ? 'opacity-50 pointer-events-none' : 'bg-brand-muted text-brand-dark hover:bg-brand-primary hover:text-white'}`}>
                        {busy ? 'Uploading…' : imgSrc ? '📷 Change photo' : '📷 Upload photo'}
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={e => handleFileChange(cat, e)} />
                      </label>
                      {!isEditing && (
                        <>
                          <button
                            onClick={() => setEditing({ id: cat.id, name: cat.name ?? '', description: cat.description ?? '' })}
                            className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-brand-muted text-brand-dark hover:bg-brand-primary hover:text-white transition-colors"
                          >
                            ✏️ Edit text
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(cat)}
                            disabled={deleting[cat.id]}
                            className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-colors disabled:opacity-50"
                          >
                            {deleting[cat.id] ? 'Deleting…' : '🗑️ Delete'}
                          </button>
                        </>
                      )}
                    </div>
                    {imgErrors[cat.id] && (
                      <p className="text-red-500 text-[11px] mt-1">{imgErrors[cat.id]}</p>
                    )}
                  </div>
                </div>

                {branches.length > 1 && (
                  <details className="text-xs">
                    <summary className="cursor-pointer font-semibold text-gray-500">
                      Photo and text changes apply to: {targets(cat).length === 1 ? 'this branch only' : `${targets(cat).length} branches`}
                    </summary>
                    <div className="pt-2">
                      <BranchPicker
                        branches={branches}
                        selected={targets(cat)}
                        locked={cat.branch_id}
                        onChange={ids => setAlso(p => ({ ...p, [cat.id]: ids.filter(id => id !== cat.branch_id) }))}
                      />
                    </div>
                  </details>
                )}

                {/* Inline text editor */}
                {isEditing && (
                  <div className="bg-brand-cream rounded-xl p-3 space-y-2">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Category Name</label>
                      <input
                        value={editing.name}
                        onChange={e => setEditing(p => ({ ...p, name: e.target.value }))}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-semibold outline-none focus:border-brand-primary bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Description <span className="normal-case font-normal">(shown to customers)</span></label>
                      <textarea
                        value={editing.description}
                        onChange={e => setEditing(p => ({ ...p, description: e.target.value }))}
                        rows={2}
                        placeholder="e.g. Choice of fried rice, jollof or spaghetti with chicken"
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-brand-primary bg-white resize-none"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={saveTextEdits}
                        disabled={saving || !editing.name.trim()}
                        className="flex-1 text-xs font-bold bg-brand-primary text-white rounded-lg py-2 disabled:opacity-50"
                      >
                        {saving ? 'Saving…' : 'Save'}
                      </button>
                      <button
                        onClick={() => setEditing(null)}
                        className="px-4 text-xs font-bold text-gray-500 bg-white border border-gray-200 rounded-lg py-2"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
          <div className="px-4 py-2.5 bg-brand-cream">
            <p className="text-[11px] text-gray-500 font-semibold">Photos: 800 × 600 px · JPG or WebP · under 300 KB</p>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Order Detail Modal ────────────────────────────────────────
function OrderModal({ order, onClose, onStatusChange, onAddTime }) {
  if (!order) return null
  const statusOptions = ['paid','preparing','ready','delivered','failed','cancelled']

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center" onClick={onClose}>
      <div
        className="bg-white rounded-t-3xl w-full max-w-lg p-6 animate-slide-up max-h-[85dvh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold">
            Order #{String(order.id).slice(-6).toUpperCase()}
          </h2>
          <span className={`text-xs font-bold px-2 py-1 rounded-lg ${STATUS_STYLES[order.status] ?? 'bg-gray-100'}`}>
            {STATUS_LABELS[order.status] ?? order.status}
          </span>
        </div>

        {/* Customer info */}
        <div className="bg-brand-cream rounded-2xl p-4 space-y-2 mb-4 text-sm">
          <Row label="Name"     value={order.customer_name} />
          {(() => {
            const parts = (order.delivery_location ?? '').split('\n')
            const zone  = parts[0]
            const link  = parts[1]
            return (
              <div className="flex items-start justify-between gap-2">
                <span className="text-gray-500 flex-shrink-0">Location</span>
                <div className="text-right">
                  <span className="font-semibold text-brand-dark">{zone}</span>
                  {link && (
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-end gap-1 mt-1 text-xs font-bold text-blue-600 underline"
                    >
                      📍 Open in Google Maps
                    </a>
                  )}
                </div>
              </div>
            )
          })()}
          <Row label="MoMo"     value={order.momo_number} />
          <Row label="Time"     value={`${formatDate(order.created_at)} · ${formatTime(order.created_at)}`} />
          <Row label="Total"    value={formatGHS(order.total_amount)} bold />
          {order.delivered_by && (
            <Row label="Delivered by" value={`${order.delivered_by}${order.delivered_at ? ' · ' + formatTime(order.delivered_at) : ''}`} />
          )}
          {order.actioned_by && (
            <Row label="Actioned by" value={`${order.actioned_by}${order.actioned_at ? ' · ' + formatTime(order.actioned_at) : ''}`} />
          )}
          {order.payment_failure_reason && (
            <Row label="Payment problem" value={order.payment_failure_reason} />
          )}
        </div>

        {/* Special instructions */}
        {order.notes && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-2xl px-4 py-3 mb-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-yellow-600 mb-1">
              ⚠️ Special Instructions
            </p>
            <p className="text-sm text-yellow-900 font-semibold">{order.notes}</p>
          </div>
        )}

        {/* Items */}
        <div className="space-y-2 mb-5">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Items</p>
          {order.items?.map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span className="text-gray-700">{item.quantity}× {item.name}</span>
              <span className="font-semibold">{formatGHS(item.price * item.quantity)}</span>
            </div>
          ))}
        </div>

        {/* Bump wait time — only useful while order is still being prepared */}
        {['paid', 'preparing'].includes(order.status) && onAddTime && (
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
              Extend Wait Time <span className="text-gray-300 font-normal normal-case">(currently {order.wait_time_minutes ?? 30} min)</span>
            </p>
            <div className="flex gap-2">
              {[5, 10, 15].map(mins => (
                <button
                  key={mins}
                  onClick={() => onAddTime(order.id, mins)}
                  className="flex-1 py-2 rounded-xl text-xs font-bold border-2 border-brand-primary text-brand-primary active:bg-brand-cream transition-colors"
                >
                  +{mins} min
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Update status */}
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Update Status</p>
          <div className="grid grid-cols-2 gap-2">
            {statusOptions.map(s => (
              <button
                key={s}
                onClick={() => onStatusChange(order.id, s)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border-2 transition-colors
                  ${order.status === s
                    ? 'border-brand-dark bg-brand-primary text-white'
                    : 'border-gray-200 text-gray-600 active:bg-gray-50'
                  }`}
              >
                {STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, bold }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className={`font-semibold text-right ${bold ? 'text-brand-primary text-base' : 'text-brand-dark'}`}>
        {value}
      </span>
    </div>
  )
}

// ── Menu Item Form Modal ──────────────────────────────────────
function MenuItemModal({ item, categories, branches, onSave, onClose, saving }) {
  const isNew = !item.id
  const [form,        setForm]        = useState(item)
  const [imgUploading, setImgUploading] = useState(false)
  const [imgError,    setImgError]    = useState('')
  const [branchIds,   setBranchIds]   = useState(item.branch_id ? [item.branch_id] : [])
  const [findingBranches, setFindingBranches] = useState(!isNew && branches.length > 1)

  // Editing: start with every branch that already has this dish ticked
  useEffect(() => {
    if (isNew || branches.length < 2) return
    const norm = s => String(s ?? '').trim().toLowerCase()
    const nameOf = id => norm(categories.find(c => c.id === id)?.name)
    let live = true
    supabase.from('menu_items').select('branch_id, category_id')
      .ilike('name', item.name.trim().replace(/[\\%_]/g, '\\$&'))
      .then(({ data }) => {
        if (!live) return
        const has = (data ?? []).filter(r => nameOf(r.category_id) === nameOf(item.category_id)).map(r => r.branch_id)
        setBranchIds(ids => [...new Set([...ids, ...has])])
        setFindingBranches(false)
      })
    return () => { live = false }
  }, [])

  function set(key, val) { setForm(f => ({ ...f, [key]: val })) }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setImgError('')

    // For new items without an id, show a local preview only — the URL
    // will be uploaded after save when we have a real id.
    if (isNew) {
      const localUrl = URL.createObjectURL(file)
      set('image', localUrl)
      set('_pendingImageFile', file)
      e.target.value = ''
      return
    }

    setImgUploading(true)
    try {
      const fd = new FormData()
      fd.append('menuItemId', item.id)
      fd.append('file', file)
      const data = await staffApi('/api/admin/upload-menu-image', fd)
      set('image', data.imageUrl)
    } catch (err) {
      setImgError(err.message)
    } finally {
      setImgUploading(false)
      e.target.value = ''
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim() || form.price === '' || !form.branch_id || !branchIds.length) return
    onSave(form, branchIds)
  }

  const branchCats = categories.filter(c => c.branch_id === form.branch_id)

  // The category list comes from one "home" branch: the dish's own when editing,
  // otherwise one of the ticked ones. Carry the choice across by name.
  function pickBranches(ids) {
    setBranchIds(ids)
    if (ids.includes(form.branch_id)) return
    const home = ids[0] ?? ''
    const name = categories.find(c => c.id === form.category_id)?.name
    const match = categories.find(c => c.branch_id === home && c.name === name)
    setForm(f => ({ ...f, branch_id: home, category_id: match?.id ?? '' }))
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center" onClick={onClose}>
      <div
        className="bg-white rounded-t-3xl w-full max-w-lg p-6 animate-slide-up max-h-[90dvh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-extrabold">{isNew ? 'Add Menu Item' : 'Edit Item'}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-brand-muted flex items-center justify-center">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Branches (only shown if multiple exist) */}
          {branches.length > 1 && (
            <div>
              <p className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Branches *</p>
              <div className="border-2 border-gray-200 rounded-xl px-3 py-2.5">
                <BranchPicker branches={branches} selected={branchIds} locked={isNew ? null : item.branch_id} onChange={pickBranches} />
              </div>
              {!isNew && branchIds.length > 1 && (
                <p className="text-[11px] text-gray-400 mt-1">
                  Saving gives every ticked branch these details, including price. Untick a branch to leave it as it is. Each keeps its own Available setting.
                </p>
              )}
              {branchIds.length === 0 && <p className="text-[11px] text-red-500 mt-1">Tick at least one branch.</p>}
            </div>
          )}

          {/* Name */}
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Item Name *</label>
            <input
              value={form.name}
              onChange={e => set('name', e.target.value)}
              placeholder="e.g. Jollof Rice + Chicken"
              className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Description</label>
            <textarea
              value={form.description ?? ''}
              onChange={e => set('description', e.target.value)}
              placeholder="Short description…"
              rows={2}
              className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary resize-none"
            />
          </div>

          {/* Price + Category row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Price (GH₵) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={e => set('price', e.target.value)}
                placeholder="0.00"
                className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Category *</label>
              <select
                value={form.category_id ?? ''}
                onChange={e => set('category_id', e.target.value)}
                className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary bg-white"
                required
              >
                <option value="">Select…</option>
                {branchCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          {/* Sort order + Prep time row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Sort Order</label>
              <input
                type="number"
                min="0"
                value={form.sort_order ?? 0}
                onChange={e => set('sort_order', e.target.value)}
                className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Prep Time (mins)</label>
              <input
                type="number"
                min="1"
                max="120"
                value={form.wait_time_minutes ?? 30}
                onChange={e => set('wait_time_minutes', e.target.value)}
                className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary"
              />
            </div>
          </div>

          {/* Image upload */}
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Photo</label>
            <div className="flex items-center gap-3">
              {/* Thumbnail */}
              <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-brand-cream border border-brand-muted flex items-center justify-center">
                {form.image
                  ? <img src={form.image} alt="preview" className="w-full h-full object-cover" />
                  : <span className="text-2xl">🌯</span>
                }
              </div>
              <div className="flex-1 space-y-1.5">
                <label className={`inline-flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer transition-colors
                  ${imgUploading ? 'opacity-50 pointer-events-none bg-brand-muted text-brand-dark' : 'bg-brand-muted text-brand-dark hover:bg-brand-primary hover:text-white'}`}>
                  {imgUploading ? '⏳ Uploading…' : form.image ? '📷 Change photo' : '📷 Upload photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={imgUploading}
                    onChange={handleImageUpload}
                  />
                </label>
                {isNew && form.image && (
                  <p className="text-[10px] text-gray-400">Preview only — photo will upload after saving.</p>
                )}
                {imgError && <p className="text-[11px] text-red-500">{imgError}</p>}
                <p className="text-[10px] text-gray-400">JPG, PNG or WebP · max 4 MB</p>
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => set('is_available', !form.is_available)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm border-2 transition-colors
                ${form.is_available ? 'border-green-400 bg-green-50 text-green-700' : 'border-gray-200 bg-white text-gray-500'}`}
            >
              {form.is_available ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
              Available
            </button>
            <button
              type="button"
              onClick={() => set('is_popular', !form.is_popular)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm border-2 transition-colors
                ${form.is_popular ? 'border-brand-primary bg-brand-cream text-brand-primary' : 'border-gray-200 bg-white text-gray-500'}`}
            >
              <Star size={14} fill={form.is_popular ? '#F38F1D' : 'none'} stroke={form.is_popular ? '#F38F1D' : 'currentColor'} />
              Popular
            </button>
          </div>

          <button
            type="submit"
            disabled={saving || findingBranches}
            className="w-full bg-brand-primary text-white font-extrabold rounded-xl py-3 active:bg-brand-dark disabled:opacity-60 transition-colors"
          >
            {saving ? 'Saving…' : isNew ? 'Add Item' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  )
}

// ── Staff Form Modal ──────────────────────────────────────────
function StaffFormModal({ item, branches, onSave, onClose, saving }) {
  const isNew = !item.id
  const [form, setForm] = useState(item)
  function set(key, val) { setForm(f => ({ ...f, [key]: val })) }

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim() || !form.username.trim()) return
    if (isNew && !form.pin) return
    onSave(form)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center" onClick={onClose}>
      <div
        className="bg-white rounded-t-3xl w-full max-w-lg p-6 animate-slide-up max-h-[90dvh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-extrabold">{isNew ? 'Add Staff Account' : 'Edit Staff'}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-brand-muted flex items-center justify-center">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Full Name *</label>
            <input
              value={form.name}
              onChange={e => set('name', e.target.value)}
              placeholder="e.g. Ama Boateng"
              className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Username *</label>
            <input
              value={form.username}
              onChange={e => set('username', e.target.value.toLowerCase())}
              placeholder="e.g. ama"
              autoCapitalize="none"
              className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">
              PIN {isNew ? '*' : '(leave blank to keep current)'}
            </label>
            <input
              type="password"
              inputMode="numeric"
              value={form.pin}
              onChange={e => set('pin', e.target.value)}
              placeholder="4-digit PIN"
              className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-center text-xl tracking-widest font-bold outline-none focus:border-brand-primary"
              required={isNew}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Assigned Branch</label>
            <select
              value={form.branch_id ?? ''}
              onChange={e => set('branch_id', e.target.value)}
              className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary bg-white"
            >
              <option value="">All Branches</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <p className="text-[11px] text-gray-400 mt-1">Staff will only see orders for their assigned branch.</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Role *</label>
            <div className="flex gap-2">
              {[
                { value: 'staff',    label: '👨‍🍳 Kitchen',  color: 'border-blue-400 bg-blue-50 text-blue-600' },
                { value: 'delivery', label: '🛵 Delivery',   color: 'border-green-500 bg-green-50 text-green-700' },
                { value: 'admin',    label: '🛡 Admin',      color: 'border-brand-primary bg-brand-cream text-brand-primary' },
              ].map(({ value, label, color }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => set('role', value)}
                  className={`flex-1 py-2.5 rounded-xl font-bold text-xs border-2 transition-colors
                    ${form.role === value ? color : 'border-gray-200 bg-white text-gray-500'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {form.role === 'admin' && (
              <p className="text-[11px] text-brand-primary font-semibold mt-2">
                ⚠️ Admin can access all tabs including Menu, Reviews, and Staff management.
              </p>
            )}
            {form.role === 'delivery' && (
              <p className="text-[11px] text-green-700 font-semibold mt-2">
                🛵 Delivery accounts log in at /delivery — they only see active delivery orders.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-brand-primary text-white font-extrabold rounded-xl py-3 active:bg-brand-dark disabled:opacity-60 transition-colors"
          >
            {saving ? 'Saving…' : isNew ? 'Create Account' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  )
}

// ── Main Admin Dashboard ──────────────────────────────────────
export default function AdminPage() {
  const [currentUser,    setCurrentUser]    = useState(null)   // { role, name }
  // Subscribe for push after login — works for both admin and staff roles
  useAdminPush(!!currentUser)
  const [activeTab,      setActiveTab]      = useState('orders')
  const [orders,         setOrders]         = useState([])
  const [loading,        setLoading]        = useState(true)
  const [selectedDate,   setSelectedDate]   = useState(() => new Date().toISOString().split('T')[0])
  const [selectedOrder,  setSelectedOrder]  = useState(null)
  const [refreshing,     setRefreshing]     = useState(false)
  const [statusFilter,   setStatusFilter]   = useState('all')
  const [reviews,        setReviews]        = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [branches,       setBranches]       = useState([])
  const [branchFilter,   setBranchFilter]   = useState('all')

  // Menu tab state
  const MENU_PAGE_SIZE = 10
  const [menuItems,   setMenuItems]   = useState([])
  const [menuLoading, setMenuLoading] = useState(false)
  const [menuPage,    setMenuPage]    = useState(0)
  const [menuTotal,   setMenuTotal]   = useState(0)
  const [menuBranch,  setMenuBranch]  = useState('all')
  const [menuSearch,  setMenuSearch]  = useState('')
  const [categories,  setCategories]  = useState([])
  const [menuForm,    setMenuForm]    = useState(null)   // null=closed, {}=add, item=edit
  const [formSaving,  setFormSaving]  = useState(false)

  // Staff tab state (admin only)
  const [staffList,    setStaffList]    = useState([])
  const [staffLoading, setStaffLoading] = useState(false)
  const [staffForm,    setStaffForm]    = useState(null)  // null=closed, {}=add, item=edit
  const [staffSaving,  setStaffSaving]  = useState(false)
  const [staffError,   setStaffError]   = useState('')

  // Promos tab state (admin only)
  const [promos,       setPromos]       = useState([])
  const [promosLoading,setPromosLoading]= useState(false)
  const [promoForm,    setPromoForm]    = useState(null)  // null=closed, {}=add, item=edit
  const [promoSaving,      setPromoSaving]      = useState(false)
  const [promoError,       setPromoError]       = useState('')
  const [promoImgUploading,setPromoImgUploading]= useState(false)

  // Branches tab state (admin only)
  const [branchForm,    setBranchForm]    = useState(null)
  const [branchSaving,  setBranchSaving]  = useState(false)
  const [branchError,   setBranchError]   = useState('')
  const [newLocation,   setNewLocation]   = useState('')
  const [newSmsPhone,   setNewSmsPhone]   = useState('')

  const isAdmin = currentUser?.role === 'admin'

  // Export state
  const [exportOpen,    setExportOpen]    = useState(false)
  const [exporting,     setExporting]     = useState(false)
  const [exportFrom,    setExportFrom]    = useState('')
  const [exportTo,      setExportTo]      = useState('')
  const [exportFromTime, setExportFromTime] = useState('')
  const [exportToTime,   setExportToTime]   = useState('')
  const [exportBranch,   setExportBranch]   = useState('all')
  const [viewTo,         setViewTo]         = useState(() => new Date().toISOString().split('T')[0])
  const [viewFromTime,   setViewFromTime]   = useState('')
  const [viewToTime,     setViewToTime]     = useState('')
  const [ordersError,    setOrdersError]    = useState('')
  const [visibleOrders,  setVisibleOrders]  = useState(100)
  const ordersRequest = useRef(0)      // only the newest load may update the screen
  const exportRef = useRef(null)

  // Close export dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (exportRef.current && !exportRef.current.contains(e.target)) setExportOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  async function handleExport(type) {
    let start = null, end = null, period = 'ALL', empty = 'No orders found.'

    if (type === 'day') {
      start = exportStart(activeDate)
      end = exportEnd(activeDate)
      period = activeDate
      empty = 'No orders for this day.'
    } else if (type === 'month') {
      const [y, m] = activeDate.split('-')
      const lastDay = String(new Date(y, m, 0).getDate()).padStart(2, '0')
      start = exportStart(`${y}-${m}-01`)
      end = exportEnd(`${y}-${m}-${lastDay}`)
      period = `${y}-${m}`
      empty = 'No orders for this month.'
    } else if (type === 'range') {
      if (!exportFrom || !exportTo) { alert('Please select both a start and end date.'); return }
      start = exportStart(exportFrom, exportFromTime)
      end = exportEnd(exportTo, exportToTime)
      if (new Date(start) >= new Date(end)) { alert('The start must be before the end.'); return }
      const stamp = (d, t) => t ? `${d}_${t.replace(':', '')}` : d
      period = `${stamp(exportFrom, exportFromTime)}_to_${stamp(exportTo, exportToTime)}`
      empty = 'No orders in this range.'
    }

    setExportOpen(false)
    setExporting(true)

    // Staff tied to a branch always export that branch.
    const branchId = currentUser?.branch_id || (exportBranch !== 'all' ? exportBranch : null)
    const branchName = branchId ? branches.find(b => b.id === branchId)?.name : null
    const branchPart = branchName ? `${branchName.replace(/[^a-z0-9]+/gi, '-')}_` : branchId ? '' : 'All-Branches_'

    try {
      const { orders: all } = await staffApi('/api/admin/orders', { from: start, before: end, branchId })
      if (!all.length) alert(empty)
      else downloadExcel(ordersToRows(all, branches), `NYS_Orders_${branchPart}${period}.xlsx`)
    } catch (err) {
      alert(`Export failed: ${err.message}`)
    } finally {
      setExporting(false)
    }
  }

  const logout = useCallback(() => {
    setStaffSession(null)
    setCurrentUser(null)
    setActiveTab('orders')
    setOrders([])
    setReviews([])
    setStaffList([])
    setSelectedOrder(null)
    setMenuForm(null)
    setStaffForm(null)
    setPromoForm(null)
    setBranchForm(null)
    setLoading(true)
  }, [])

  const fetchBranches = useCallback(async () => {
    try {
      const { data } = await staffApi('/api/admin/data', { resource: 'branches' })
      setBranches(data ?? [])
    } catch (err) {
      console.error('[admin] could not load branches:', err.message)
    }
  }, [])

  // Load branches once on login
  useEffect(() => {
    if (!currentUser) return
    setStaffSessionExpiry(logout)
    fetchBranches()
  }, [currentUser, logout, fetchBranches])

  // Staff and delivery can only see today (GMT). Admin sees the selected date.
  const isStaffOrDelivery = currentUser?.role === 'staff' || currentUser?.role === 'delivery'
  const todayGMT = new Date().toISOString().split('T')[0]
  const activeDate = isStaffOrDelivery ? todayGMT : selectedDate

  // The period shown on screen. Empty start/end means the filter isn't valid yet.
  let viewStart = '', viewEnd = '', viewError = ''
  if (isStaffOrDelivery) {
    viewStart = exportStart(todayGMT)
    viewEnd = exportEnd(todayGMT)
  } else if (!selectedDate || !viewTo) {
    viewError = 'Choose both a From and a To date.'
  } else {
    viewStart = exportStart(selectedDate, viewFromTime)
    viewEnd = exportEnd(viewTo, viewToTime)
    if (new Date(viewStart) >= new Date(viewEnd)) {
      viewError = 'The From time must be before the To time.'
      viewStart = viewEnd = ''
    }
  }

  // New filter: clear the old list so it's never shown under the new period.
  useEffect(() => {
    setOrders([])
    setOrdersError('')
    setLoading(true)
    setVisibleOrders(100)
  }, [viewStart, viewEnd, branchFilter])

  const fetchOrders = useCallback(async () => {
    const request = ++ordersRequest.current
    if (!viewStart) {
      setOrders([])
      setLoading(false)
      setRefreshing(false)
      return
    }
    setRefreshing(true)
    try {
      const data = await staffApi('/api/admin/orders', { from: viewStart, before: viewEnd, branchId: branchFilter })
      if (request !== ordersRequest.current) return
      setOrders(data.orders)
      setOrdersError('')
    } catch (err) {
      console.error('[admin] could not load orders:', err.message)
      if (request === ordersRequest.current) setOrdersError('Could not load orders. Check your connection and refresh.')
    }
    if (request === ordersRequest.current) {
      setLoading(false)
      setRefreshing(false)
    }
  }, [viewStart, viewEnd, branchFilter, currentUser])

  const fetchMenuItems = useCallback(async () => {
    setMenuLoading(true)
    let query = supabase
      .from('menu_items')
      .select('id, name, description, price, image, is_available, is_popular, sort_order, wait_time_minutes, branch_id, category_id, categories(name)', { count: 'exact' })
      .order('sort_order')
      .range(menuPage * MENU_PAGE_SIZE, menuPage * MENU_PAGE_SIZE + MENU_PAGE_SIZE - 1)
    if (menuBranch !== 'all') query = query.eq('branch_id', menuBranch)
    if (menuSearch.trim()) query = query.ilike('name', `%${menuSearch.trim()}%`)
    const { data, count } = await query
    // Deleting the last item on a page would otherwise leave it empty
    if (menuPage > 0 && !data?.length) { setMenuPage(p => p - 1); return }
    setMenuItems(data ?? [])
    setMenuTotal(count ?? 0)
    setMenuLoading(false)
  }, [menuPage, menuBranch, menuSearch])

  const fetchCategories = useCallback(async () => {
    const { data } = await supabase.from('categories').select('id, name, description, branch_id, image, sort_order').order('sort_order')
    setCategories(data ?? [])
  }, [])

  const fetchReviews = useCallback(async () => {
    if (!isAdmin) return
    try {
      const { data } = await staffApi('/api/admin/data', { resource: 'reviews' })
      setReviews(data ?? [])
    } catch (err) {
      console.error('[admin] could not load reviews:', err.message)
    }
    setReviewsLoading(false)
  }, [isAdmin])

  useEffect(() => {
    if (currentUser) { fetchOrders(); fetchReviews() }
  }, [currentUser, fetchOrders, fetchReviews])

  useEffect(() => {
    if (currentUser && activeTab === 'menu') { fetchMenuItems(); fetchCategories() }
  }, [currentUser, activeTab, fetchMenuItems, fetchCategories])

  // Poll so new orders and reviews appear without a manual refresh
  useEffect(() => {
    if (!currentUser) return
    const id = setInterval(() => { fetchOrders(); fetchReviews() }, 10000)
    return () => clearInterval(id)
  }, [currentUser, fetchOrders, fetchReviews])

  async function handleApproveReview(id, current) {
    await manageOrAlert('reviews', 'update', id, { is_approved: !current })
    fetchReviews()
  }

  async function handleDeleteReview(id) {
    if (!confirm('Delete this review permanently?')) return
    await manageOrAlert('reviews', 'delete', id)
    fetchReviews()
  }

  const fetchPromos = useCallback(async () => {
    setPromosLoading(true)
    try {
      const { data } = await staffApi('/api/admin/data', { resource: 'promos' })
      setPromos(data ?? [])
    } catch (err) {
      setPromoError(err.message)
    }
    setPromosLoading(false)
  }, [])

  useEffect(() => {
    if (currentUser && activeTab === 'promos' && isAdmin) fetchPromos()
  }, [currentUser, activeTab, isAdmin, fetchPromos])

  async function handlePromoToggle(id, current) {
    await manageOrAlert('promos', 'update', id, { active: !current })
    fetchPromos()
  }

  async function handlePromoDelete(id) {
    if (!confirm('Delete this promo permanently?')) return
    await manageOrAlert('promos', 'delete', id)
    fetchPromos()
  }

  async function handlePromoSave() {
    setPromoError('')
    if (!promoForm?.title?.trim()) { setPromoError('Title is required.'); return }
    setPromoSaving(true)
    const payload = {
      title:    promoForm.title.trim(),
      subtitle: promoForm.subtitle?.trim() || null,
      code:     promoForm.code?.trim().toUpperCase() || null,
      active:   promoForm.active ?? true,
      ends_at:  promoForm.ends_at || null,
    }
    try {
      await manage('promos', promoForm.id ? 'update' : 'create', promoForm.id, payload)
    } catch (err) {
      setPromoError(err.message)
      return
    } finally {
      setPromoSaving(false)
    }
    setPromoForm(null)
    fetchPromos()
  }

  async function handlePromoImageUpload(e, promoId) {
    const file = e.target.files?.[0]
    if (!file || !promoId) return
    setPromoImgUploading(true)
    const form = new FormData()
    form.append('promoId', promoId)
    form.append('file', file)
    try {
      const data = await staffApi('/api/admin/upload-promo-image', form)
      setPromoForm(p => ({ ...p, image: data.imageUrl }))
      fetchPromos()
    } catch (err) {
      setPromoError(err.message || 'Image upload failed.')
    }
    setPromoImgUploading(false)
    e.target.value = ''
  }

  async function handleBranchSave() {
    setBranchError('')
    if (!branchForm?.name?.trim()) { setBranchError('Branch name is required.'); return }
    setBranchSaving(true)
    const slug = branchForm.slug?.trim() ||
      branchForm.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const payload = {
      name:               branchForm.name.trim(),
      slug,
      address:            branchForm.address?.trim() || null,
      phone:              branchForm.phone?.trim() || null,
      whatsapp:           branchForm.whatsapp?.trim() || null,
      delivery_locations: branchForm.delivery_locations ?? [],
      sms_recipients:     (branchForm.sms_recipients ?? []).filter(p => p?.trim()),
      business_hours:     branchForm.business_hours ?? null,
      is_active:          branchForm.is_active ?? true,
      sort_order:         parseInt(branchForm.sort_order) || 0,
    }
    try {
      await manage('branches', branchForm.id ? 'update' : 'create', branchForm.id, payload)
    } catch (err) {
      setBranchError(err.message)
      return
    } finally {
      setBranchSaving(false)
    }
    setBranchForm(null)
    setNewLocation('')
    setNewSmsPhone('')
    fetchBranches()
  }

  async function handleBranchToggle(id, current) {
    await manageOrAlert('branches', 'update', id, { is_active: !current })
    fetchBranches()
  }

  async function handleBranchDelete(id) {
    if (!confirm('Delete this branch and its whole menu? This cannot be undone.')) return
    await manageOrAlert('branches', 'delete', id)
    fetchBranches()
  }

  async function handleMenuSave(formData, branchIds) {
    setFormSaving(true)
    const payload = {
      name:              formData.name.trim(),
      description:       formData.description?.trim() || null,
      price:             parseFloat(formData.price),
      image:             formData._pendingImageFile ? null : (formData.image?.trim() || null),
      is_available:      formData.is_available,
      is_popular:        formData.is_popular,
      sort_order:        parseInt(formData.sort_order) || 0,
      category_id:       formData.category_id || null,
      branch_id:         formData.branch_id,
      wait_time_minutes: parseInt(formData.wait_time_minutes) || 30,
      branch_ids:        branchIds,
    }
    try {
      if (formData.id) {
        await manage('menu_items', 'update', formData.id, payload)
      } else {
        const inserted = await manage('menu_items', 'create', undefined, payload)
        // Upload the pending image now that we have real ids
        if (formData._pendingImageFile) {
          try {
            for (const id of inserted.ids) {
              const fd = new FormData()
              fd.append('menuItemId', id)
              fd.append('file', formData._pendingImageFile)
              await staffApi('/api/admin/upload-menu-image', fd)
            }
          } catch (err) {
            alert('The item was saved, but the photo did not upload: ' + err.message)
          }
        }
      }
      setMenuForm(null)
    } catch (err) {
      // Keep the form open so nothing typed is lost
      alert(err.message)
    }
    setFormSaving(false)
    fetchMenuItems()
    fetchCategories()
  }

  async function handleMenuDelete(id) {
    if (!confirm('Delete this menu item? This cannot be undone.')) return
    await manageOrAlert('menu_items', 'delete', id)
    fetchMenuItems()
  }

  async function handleMenuToggle(item, field) {
    await manageOrAlert('menu_items', 'update', item.id, { [field]: !item[field] })
    fetchMenuItems()
  }

  // ── Staff CRUD ────────────────────────────────────────────────
  const fetchStaff = useCallback(async () => {
    setStaffLoading(true)
    setStaffError('')
    try {
      const { data } = await staffApi('/api/admin/data', { resource: 'staff' })
      setStaffList(data ?? [])
    } catch (err) {
      setStaffError(err.message)
    }
    setStaffLoading(false)
  }, [])

  useEffect(() => {
    if (currentUser && activeTab === 'staff' && isAdmin) fetchStaff()
  }, [currentUser, activeTab, isAdmin, fetchStaff])

  async function handleStaffSave(form) {
    setStaffSaving(true)
    setStaffError('')
    const payload = {
      name:      form.name.trim(),
      username:  form.username.trim().toLowerCase(),
      pin:       form.pin,
      role:      form.role,
      is_active: form.is_active ?? true,
      branch_id: form.branch_id || null,
    }
    try {
      // A blank PIN on edit keeps the current one (handled by the server)
      await manage('staff', form.id ? 'update' : 'create', form.id, payload)
    } catch (err) {
      setStaffError(err.message)
      setStaffSaving(false)
      return
    }
    setStaffSaving(false)
    setStaffForm(null)
    fetchStaff()
  }

  async function handleStaffDelete(id) {
    if (!confirm('Remove this staff account permanently?')) return
    await manageOrAlert('staff', 'delete', id)
    fetchStaff()
  }

  async function handleStaffToggle(member) {
    await manageOrAlert('staff', 'update', member.id, { is_active: !member.is_active })
    fetchStaff()
  }

  async function handleAddTime(orderId, extraMinutes) {
    const current = selectedOrder?.wait_time_minutes ?? 30
    const newMins = current + extraMinutes
    try {
      await staffApi('/api/admin/update-order', { orderId, wait_time_minutes: newMins })
    } catch (err) {
      alert(err.message)
      return
    }
    setSelectedOrder(prev => prev ? { ...prev, wait_time_minutes: newMins } : null)
    fetchOrders()
  }

  async function handleStatusChange(orderId, newStatus) {
    try {
      await staffApi('/api/admin/update-order', { orderId, status: newStatus })
    } catch (err) {
      alert('Status update failed: ' + err.message)
      return
    }

    // SMS + push are sent server-side in update-order.js — nothing extra needed here
    setSelectedOrder(prev => prev ? { ...prev, status: newStatus } : null)
    fetchOrders()
  }

  if (!currentUser) return <LoginScreen onLogin={user => setCurrentUser(user)} />

  const filtered = statusFilter === 'all'
    ? orders
    : orders.filter(o => o.status === statusFilter)

  const paidOrders    = orders.filter(o => o.status === 'paid' || o.status === 'delivered' || o.status === 'preparing' || o.status === 'ready')
  const totalRevenue  = paidOrders.reduce((s, o) => s + Number(o.total_amount), 0)
  const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'awaiting_payment')
  const failedOrders  = orders.filter(o => o.status === 'failed' || o.status === 'cancelled')

  const isToday = isStaffOrDelivery ||
    (selectedDate === todayGMT && viewTo === todayGMT && !viewFromTime && !viewToTime)
  const shortDate = d => d ? formatDate(d + 'T12:00:00') : '—'
  const sameDay = selectedDate === viewTo
  const viewLabel = isToday ? 'Today'
    : sameDay && !viewFromTime && !viewToTime ? shortDate(selectedDate)
    : sameDay ? `${shortDate(selectedDate)}, ${viewFromTime || '00:00'} – ${viewToTime || '23:59'}`
    : `${shortDate(selectedDate)}${viewFromTime ? ` ${viewFromTime}` : ''} – ${shortDate(viewTo)}${viewToTime ? ` ${viewToTime}` : ''}`

  function resetViewToToday() {
    setSelectedDate(todayGMT)
    setViewTo(todayGMT)
    setViewFromTime('')
    setViewToTime('')
  }

  return (
    <>
      <Head>
        <title>Admin · New York Shawarma</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-brand-border shadow-sm">
          <div className="max-w-[1400px] mx-auto flex items-center justify-between px-4 h-[60px]">
            <div>
              <p className="font-extrabold text-brand-dark leading-tight">Kitchen Admin</p>
              <p className="text-[11px] text-gray-400">New York Shawarma · Owner Dashboard</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => ({
                  orders: fetchOrders, reviews: fetchReviews, staff: fetchStaff, promos: fetchPromos, branches: fetchBranches,
                  menu: () => { fetchMenuItems(); fetchCategories() },
                })[activeTab]()}
                className={`w-9 h-9 rounded-xl bg-brand-muted flex items-center justify-center ${refreshing ? 'animate-spin' : ''}`}
              >
                <RefreshCw size={16} className="text-brand-dark" />
              </button>
              <button
                onClick={logout}
                className="w-9 h-9 rounded-xl bg-brand-muted flex items-center justify-center"
              >
                <LogOut size={16} className="text-brand-dark" />
              </button>
            </div>
          </div>
        </header>

        {/* Role badge */}
        <div className="max-w-[1400px] mx-auto px-4 pt-2">
          <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full
            ${isAdmin ? 'bg-brand-primary/10 text-brand-primary' : 'bg-blue-50 text-blue-600'}`}>
            {isAdmin ? <ShieldCheck size={11} /> : <Users size={11} />}
            {isAdmin ? `Admin · ${currentUser.name}` : `Staff · ${currentUser.name}`}
          </span>
        </div>

        {/* Tab switcher */}
        <div className="max-w-[1400px] mx-auto px-4 pt-2 flex gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('orders')}
            className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm transition-colors
              ${activeTab === 'orders' ? 'bg-brand-dark text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
          >
            <ShoppingBag size={15} /> Orders
          </button>
          {isAdmin && (
            <button
              onClick={() => setActiveTab('reviews')}
              className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm transition-colors
                ${activeTab === 'reviews' ? 'bg-brand-dark text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
            >
              <MessageSquare size={15} /> Reviews
              {reviews.length > 0 && (
                <span className="bg-brand-primary text-white text-[10px] font-extrabold rounded-full w-4 h-4 flex items-center justify-center">
                  {reviews.length}
                </span>
              )}
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setActiveTab('menu')}
              className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm transition-colors
                ${activeTab === 'menu' ? 'bg-brand-dark text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
            >
              <UtensilsCrossed size={15} /> Menu
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setActiveTab('staff')}
              className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm transition-colors
                ${activeTab === 'staff' ? 'bg-brand-dark text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
            >
              <Users size={15} /> Staff
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setActiveTab('promos')}
              className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm transition-colors
                ${activeTab === 'promos' ? 'bg-brand-dark text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
            >
              <Tag size={15} className="text-yellow-400" /> Promos
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setActiveTab('branches')}
              className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm transition-colors
                ${activeTab === 'branches' ? 'bg-brand-dark text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
            >
              <MapPin size={15} className="text-blue-400" /> Branches
            </button>
          )}
        </div>

        <div className="max-w-[1400px] mx-auto px-4 py-5 space-y-5">

          {/* ── REVIEWS TAB ─────────────────────────────────── */}
          {activeTab === 'reviews' && isAdmin && (
            <div className="space-y-3">
              {reviewsLoading ? (
                [...Array(3)].map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl h-24 animate-pulse" />
                ))
              ) : reviews.length === 0 ? (
                <div className="text-center py-16">
                  <Star size={40} className="text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-400 font-semibold">No reviews yet</p>
                </div>
              ) : reviews.map(review => (
                <div key={review.id} className="bg-white rounded-2xl p-4 border border-brand-muted shadow-sm">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-brand-dark text-sm">{review.customer_name}</p>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${review.is_approved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {review.is_approved ? '✅ Visible' : '⏸ Hidden'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mt-0.5">
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} size={12}
                            fill={review.rating >= s ? '#F38F1D' : 'none'}
                            stroke={review.rating >= s ? '#F38F1D' : '#D1D5DB'}
                            strokeWidth={1.5}
                          />
                        ))}
                        <span className="text-xs text-gray-400 ml-1">
                          {new Date(review.created_at).toLocaleDateString('en-GH', { day:'numeric', month:'short', year:'numeric' })}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleApproveReview(review.id, review.is_approved)}
                        title={review.is_approved ? 'Hide review' : 'Approve review'}
                        className="w-8 h-8 rounded-lg bg-brand-muted flex items-center justify-center active:bg-gray-200"
                      >
                        <CheckCircle2 size={15} className={review.is_approved ? 'text-green-500' : 'text-gray-400'} />
                      </button>
                      <button
                        onClick={() => handleDeleteReview(review.id)}
                        title="Delete review"
                        className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center active:bg-red-100"
                      >
                        <Trash2 size={15} className="text-red-400" />
                      </button>
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-sm text-gray-600 leading-relaxed bg-brand-cream rounded-xl px-3 py-2">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* ── ORDERS TAB ──────────────────────────────────── */}
          {activeTab === 'orders' && <>

          {/* Date picker + Export */}
          <div className="flex items-start gap-2">
            {/* Staff and delivery are locked to today — hide the date pickers */}
            {isStaffOrDelivery ? (
              <div className="flex-1 border-2 border-gray-200 rounded-xl px-4 py-2.5 bg-gray-50 text-sm font-semibold text-gray-500 text-center">
                📅 Today only
              </div>
            ) : (
              <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-2 gap-2">
                {[
                  ['From', selectedDate, viewFromTime, setViewFromTime, v => { setSelectedDate(v); if (v && viewTo && v > viewTo) setViewTo(v) }],
                  ['To', viewTo, viewToTime, setViewToTime, v => { setViewTo(v); if (v && selectedDate && v < selectedDate) setSelectedDate(v) }],
                ].map(([label, date, time, setTime, setDate]) => (
                  <div key={label} className="grid grid-cols-[2.5rem_minmax(0,1fr)_6.5rem] gap-1.5 items-center">
                    <span className="text-xs font-bold text-gray-500">{label}</span>
                    <input
                      type="date"
                      aria-label={`View ${label} date`}
                      value={date}
                      onChange={e => setDate(e.target.value)}
                      className="min-w-0 border-2 border-gray-200 rounded-xl px-2 py-2 font-semibold text-xs outline-none focus:border-brand-primary bg-white"
                    />
                    <input
                      type="time"
                      aria-label={`View ${label} time`}
                      value={time}
                      onChange={e => setTime(e.target.value)}
                      className="min-w-0 border-2 border-gray-200 rounded-xl px-2 py-2 font-semibold text-xs outline-none focus:border-brand-primary bg-white"
                    />
                  </div>
                ))}
              </div>
            )}
            {/* Export button — admin only */}
            {isAdmin && (
              <div className="relative flex-shrink-0" ref={exportRef}>
                <button
                  onClick={() => {
                    if (!exportOpen) {
                      setExportBranch(branchFilter)
                      // Start the custom range from what's on screen.
                      if (!isStaffOrDelivery) {
                        setExportFrom(selectedDate)
                        setExportFromTime(viewFromTime)
                        setExportTo(viewTo)
                        setExportToTime(viewToTime)
                      }
                    }
                    setExportOpen(o => !o)
                  }}
                  disabled={exporting}
                  className="flex items-center gap-1.5 px-3 py-2.5 bg-white border-2 border-gray-200 text-brand-dark font-bold text-sm rounded-xl active:bg-gray-50 disabled:opacity-50"
                  title="Export report"
                >
                  {exporting
                    ? <RefreshCw size={15} className="animate-spin" />
                    : <Download size={15} />
                  }
                  <span className="hidden sm:inline">Export</span>
                </button>

                {exportOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] max-h-[80vh] overflow-y-auto bg-white rounded-2xl shadow-xl border border-brand-muted z-50">
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 px-4 pt-3 pb-1">Export as Excel</p>

                    {/* Branch applies to every export option below */}
                    <div className="px-4 pt-1 pb-3">
                      <label htmlFor="export-branch" className="block text-xs font-bold text-brand-dark mb-1">Branch</label>
                      {currentUser?.branch_id ? (
                        <p id="export-branch" className="border border-gray-200 rounded-lg px-2 py-2 text-xs font-semibold bg-gray-50 text-gray-500">
                          {branches.find(b => b.id === currentUser.branch_id)?.name ?? 'Your Branch'}
                        </p>
                      ) : (
                        <select
                          id="export-branch"
                          value={exportBranch}
                          onChange={e => setExportBranch(e.target.value)}
                          className="w-full border border-gray-200 rounded-lg px-2 py-2 text-xs font-semibold bg-white outline-none focus:border-brand-primary"
                        >
                          <option value="all">All branches</option>
                          {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                      )}
                    </div>
                    <div className="border-t border-gray-100" />

                    <button
                      onClick={() => handleExport('day')}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-brand-dark hover:bg-brand-cream active:bg-brand-cream transition-colors"
                    >
                      <CalendarDays size={16} className="text-brand-primary flex-shrink-0" />
                      <div className="text-left">
                        <p className="font-bold">Daily Report</p>
                        <p className="text-xs text-gray-400">{new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                      </div>
                    </button>

                    <div className="border-t border-gray-100" />
                    <button
                      onClick={() => handleExport('month')}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-brand-dark hover:bg-brand-cream active:bg-brand-cream transition-colors"
                    >
                      <Calendar size={16} className="text-brand-primary flex-shrink-0" />
                      <div className="text-left">
                        <p className="font-bold">Monthly Report</p>
                        <p className="text-xs text-gray-400">{new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-GH', { month: 'long', year: 'numeric' })}</p>
                      </div>
                    </button>

                    <div className="border-t border-gray-100" />
                    {/* Custom date range */}
                    <div className="px-4 py-3 space-y-2">
                      <p className="text-xs font-bold text-brand-dark flex items-center gap-1.5">
                        <FileSpreadsheet size={14} className="text-brand-primary" /> Custom Date &amp; Time Range
                      </p>
                      <div className="grid grid-cols-[2.5rem_1fr_6.5rem] gap-1.5 items-center">
                        <span className="text-xs text-gray-400">From</span>
                        <input
                          type="date"
                          aria-label="From date"
                          value={exportFrom}
                          onChange={e => setExportFrom(e.target.value)}
                          className="min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-semibold outline-none focus:border-brand-primary"
                        />
                        <input
                          type="time"
                          aria-label="From time"
                          value={exportFromTime}
                          onChange={e => setExportFromTime(e.target.value)}
                          className="min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-semibold outline-none focus:border-brand-primary"
                        />
                        <span className="text-xs text-gray-400">To</span>
                        <input
                          type="date"
                          aria-label="To date"
                          value={exportTo}
                          onChange={e => setExportTo(e.target.value)}
                          className="min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-semibold outline-none focus:border-brand-primary"
                        />
                        <input
                          type="time"
                          aria-label="To time"
                          value={exportToTime}
                          onChange={e => setExportToTime(e.target.value)}
                          className="min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-semibold outline-none focus:border-brand-primary"
                        />
                      </div>
                      <p className="text-[10px] text-gray-400">Leave the times empty to include the whole day.</p>
                      <button
                        onClick={() => handleExport('range')}
                        className="w-full bg-brand-primary text-white text-xs font-extrabold rounded-lg py-2 active:bg-brand-primary transition-colors"
                      >
                        Download Range
                      </button>
                    </div>

                    <div className="border-t border-gray-100" />
                    <button
                      onClick={() => handleExport('all')}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-brand-dark hover:bg-brand-cream active:bg-brand-cream transition-colors"
                    >
                      <Download size={16} className="text-brand-primary flex-shrink-0" />
                      <div className="text-left">
                        <p className="font-bold">All Orders</p>
                        <p className="text-xs text-gray-400">Every order ever — no date filter</p>
                      </div>
                    </button>

                    <div className="border-t border-gray-100" />
                    <p className="text-[10px] text-gray-400 px-4 py-2 leading-relaxed">
                      Downloads an .xlsx file for Excel or Google Sheets.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {!isStaffOrDelivery && (viewError || !isToday) && (
            <div className="flex items-center justify-between gap-2">
              <p className={`text-xs font-semibold ${viewError ? 'text-red-500' : 'text-gray-500'}`}>
                {viewError || `Showing ${viewLabel}`}
              </p>
              {!isToday && (
                <button
                  onClick={resetViewToToday}
                  className="px-3 py-1.5 bg-brand-primary text-white text-xs font-bold rounded-xl flex-shrink-0"
                >
                  Today
                </button>
              )}
            </div>
          )}

          {/* Branch filter — admin sees switcher; staff sees their locked branch label */}
          {currentUser?.branch_id ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Branch</span>
              <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-primary text-white">
                {branches.find(b => b.id === currentUser.branch_id)?.name ?? 'Your Branch'}
              </span>
            </div>
          ) : branches.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              <button
                onClick={() => setBranchFilter('all')}
                className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors
                  ${branchFilter === 'all' ? 'bg-brand-dark text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
              >
                All Branches
              </button>
              {branches.map(b => (
                <button
                  key={b.id}
                  onClick={() => setBranchFilter(b.id)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors
                    ${branchFilter === b.id ? 'bg-brand-dark text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard
              icon={<ShoppingBag size={18} />}
              label="Total Orders"
              value={orders.length}
              sub={viewLabel}
              color="orange"
            />
            <StatCard
              icon={<TrendingUp size={18} />}
              label="Revenue"
              value={formatGHS(totalRevenue)}
              sub="Paid orders only"
              color="green"
            />
            <StatCard
              icon={<Clock size={18} />}
              label="Pending"
              value={pendingOrders.length}
              sub="Awaiting payment"
              color="blue"
            />
            <StatCard
              icon={<XCircle size={18} />}
              label="Failed"
              value={failedOrders.length}
              sub="Failed / Cancelled"
              color="red"
            />
          </div>

          {/* Status filter tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {['all','paid','preparing','ready','delivered','pending','failed'].map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors
                  ${statusFilter === s
                    ? 'bg-brand-dark text-white'
                    : 'bg-white border border-gray-200 text-gray-600'
                  }`}
              >
                {s === 'all' ? `All (${orders.length})` : `${STATUS_LABELS[s]} (${orders.filter(o=>o.status===s).length})`}
              </button>
            ))}
          </div>

          {ordersError && (
            <p role="alert" className="bg-red-50 text-red-600 text-sm font-semibold rounded-xl px-4 py-3">{ordersError}</p>
          )}

          {/* Orders list */}
          {loading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-white rounded-2xl h-20 animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag size={40} className="text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 font-semibold">No orders for this period</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {filtered.slice(0, visibleOrders).map(order => (
                <button
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="w-full bg-white rounded-2xl p-4 shadow-sm border border-brand-muted text-left active:scale-[0.98] transition-transform"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-extrabold text-brand-dark text-sm">
                          #{String(order.id).slice(-6).toUpperCase()}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_STYLES[order.status] ?? 'bg-gray-100'}`}>
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </div>
                      <p className="font-semibold text-sm text-brand-dark truncate">{order.customer_name}</p>
                      <p className="text-xs text-gray-400">{order.delivery_location} · {formatTime(order.created_at)}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {order.items?.length} item{order.items?.length !== 1 ? 's' : ''} ·{' '}
                        {order.items?.map(i => i.name).join(', ').slice(0, 40)}
                        {order.items?.map(i => i.name).join(', ').length > 40 ? '…' : ''}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-extrabold text-brand-primary">{formatGHS(order.total_amount)}</p>
                      <Eye size={14} className="text-gray-300 mt-1 ml-auto" />
                    </div>
                  </div>
                </button>
              ))}
              {filtered.length > visibleOrders && (
                <button
                  onClick={() => setVisibleOrders(n => n + 100)}
                  className="w-full py-3 rounded-2xl text-sm font-bold bg-white border border-gray-200 text-gray-600"
                >
                  Show more ({filtered.length - visibleOrders} left)
                </button>
              )}
            </div>
          )}

          </> /* end orders tab */}

          {/* ── MENU TAB ────────────────────────────────────── */}
          {activeTab === 'menu' && isAdmin && (
            <div className="space-y-4">

              {/* Branch filter + Add button */}
              <div className="flex items-center gap-2">
                {branches.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto no-scrollbar flex-1">
                    <button
                      onClick={() => { setMenuBranch('all'); setMenuPage(0) }}
                      className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors
                        ${menuBranch === 'all' ? 'bg-brand-dark text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
                    >
                      All
                    </button>
                    {branches.map(b => (
                      <button
                        key={b.id}
                        onClick={() => { setMenuBranch(b.id); setMenuPage(0) }}
                        className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors
                          ${menuBranch === b.id ? 'bg-brand-dark text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
                      >
                        {b.name.replace('New York Shawarma —', '')}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => setMenuForm({ name: '', description: '', price: '', image: '', is_available: true, is_popular: false, sort_order: 0, category_id: '', branch_id: menuBranch !== 'all' ? menuBranch : (branches[0]?.id ?? ''), wait_time_minutes: 30 })}
                  className="flex-shrink-0 flex items-center gap-1.5 bg-brand-primary text-white font-bold text-sm px-4 py-2 rounded-xl active:bg-brand-dark"
                >
                  <Plus size={15} /> Add Item
                </button>
              </div>

              {/* Search */}
              <div className="relative">
                <input
                  type="search"
                  value={menuSearch}
                  onChange={e => { setMenuSearch(e.target.value); setMenuPage(0) }}
                  placeholder="Search menu items…"
                  className="w-full border-2 border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors"
                />
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                {menuSearch && (
                  <button
                    onClick={() => { setMenuSearch(''); setMenuPage(0) }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg leading-none"
                  >×</button>
                )}
              </div>

              {/* Category image manager */}
              <CategoryImageManager
                categories={menuBranch === 'all' ? categories : categories.filter(c => c.branch_id === menuBranch)}
                allCategories={categories}
                branches={branches}
                onUpdate={() => { fetchCategories(); fetchMenuItems() }}
              />

              {/* Count + pagination info */}
              {menuTotal > 0 && (
                <p className="text-xs text-gray-400 font-semibold">
                  {menuSearch.trim()
                    ? `${menuTotal} result${menuTotal !== 1 ? 's' : ''} for "${menuSearch.trim()}"`
                    : `Showing ${menuPage * MENU_PAGE_SIZE + 1}–${Math.min((menuPage + 1) * MENU_PAGE_SIZE, menuTotal)} of ${menuTotal} items`}
                </p>
              )}

              {/* Menu list */}
              {menuLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="bg-white rounded-2xl h-16 animate-pulse" />
                  ))}
                </div>
              ) : menuItems.length === 0 ? (
                <div className="text-center py-16">
                  <UtensilsCrossed size={40} className="text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-400 font-semibold">No menu items</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {menuItems.map(item => (
                    <div key={item.id} className="bg-white rounded-2xl p-4 border border-brand-muted shadow-sm">
                      <div className="flex items-start gap-3">
                        {/* Image thumbnail */}
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-brand-cream flex items-center justify-center flex-shrink-0">
                            <UtensilsCrossed size={18} className="text-gray-300" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="font-bold text-brand-dark text-sm truncate">{item.name}</p>
                            {item.is_popular && (
                              <span className="text-[9px] font-extrabold bg-brand-cream text-brand-primary px-1.5 py-0.5 rounded-full">★ Popular</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-400">{item.categories?.name ?? '—'}</p>
                          <p className="text-sm font-extrabold text-brand-primary mt-0.5">{formatGHS(item.price)}</p>
                        </div>
                        {/* Inline actions */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => setMenuForm({ ...item, category_id: item.category_id ?? '', image: item.image ?? '' })}
                            title="Edit item"
                            className="w-8 h-8 rounded-lg bg-brand-muted flex items-center justify-center active:bg-gray-200"
                          >
                            <Pencil size={14} className="text-gray-500" />
                          </button>
                          <button
                            onClick={() => handleMenuDelete(item.id)}
                            title="Delete item"
                            className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center active:bg-red-100"
                          >
                            <Trash2 size={14} className="text-red-400" />
                          </button>
                        </div>
                      </div>
                      {/* Availability toggle pill — full width, clearly labeled */}
                      <button
                        onClick={() => handleMenuToggle(item, 'is_available')}
                        className={`mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-xl font-bold text-xs border-2 transition-colors active:scale-[0.98]
                          ${item.is_available
                            ? 'border-green-300 bg-green-50 text-green-700 active:bg-green-100'
                            : 'border-red-300 bg-red-50 text-red-600 active:bg-red-100'
                          }`}
                      >
                        {item.is_available
                          ? <><ToggleRight size={14} /> Available — tap to mark Out of Stock</>
                          : <><ToggleLeft  size={14} /> Out of Stock — tap to mark Available</>
                        }
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {menuTotal > MENU_PAGE_SIZE && (
                <div className="flex items-center justify-between pt-1">
                  <button
                    disabled={menuPage === 0}
                    onClick={() => setMenuPage(p => p - 1)}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl font-bold text-sm bg-white border border-gray-200 text-gray-600 disabled:opacity-40"
                  >
                    <ChevronLeft size={15} /> Prev
                  </button>
                  <span className="text-xs text-gray-500 font-semibold">
                    Page {menuPage + 1} / {Math.ceil(menuTotal / MENU_PAGE_SIZE)}
                  </span>
                  <button
                    disabled={(menuPage + 1) * MENU_PAGE_SIZE >= menuTotal}
                    onClick={() => setMenuPage(p => p + 1)}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl font-bold text-sm bg-white border border-gray-200 text-gray-600 disabled:opacity-40"
                  >
                    Next <ChevronRight size={15} />
                  </button>
                </div>
              )}

            </div>
          )}

          {/* ── STAFF TAB ────────────────────────────────────── */}
          {activeTab === 'staff' && isAdmin && (
            <div className="space-y-4">

              {/* Header row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <p className="text-xs text-gray-400 font-semibold">{staffList.length} staff member{staffList.length !== 1 ? 's' : ''}</p>
                  <button onClick={fetchStaff} className={`w-7 h-7 rounded-lg bg-brand-muted flex items-center justify-center ${staffLoading ? 'animate-spin' : ''}`}>
                    <RefreshCw size={13} className="text-brand-dark" />
                  </button>
                </div>
                <button
                  onClick={() => setStaffForm({ name: '', username: '', pin: '', role: 'staff', is_active: true, branch_id: '' })}
                  className="flex items-center gap-1.5 bg-brand-primary text-white font-bold text-sm px-4 py-2 rounded-xl active:bg-brand-dark"
                >
                  <Plus size={15} /> Add Staff
                </button>
              </div>

              {/* Error banner */}
              {staffError && (
                <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-sm text-red-600 font-semibold">
                  ⚠️ {staffError}
                </div>
              )}

              {/* Staff list */}
              {staffLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="bg-white rounded-2xl h-16 animate-pulse" />
                  ))}
                </div>
              ) : staffList.length === 0 ? (
                <div className="text-center py-16">
                  <Users size={40} className="text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-400 font-semibold">No staff accounts yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {staffList.map(member => (
                    <div key={member.id} className="bg-white rounded-2xl p-4 border border-brand-muted shadow-sm">
                      <div className="flex items-center gap-3">
                        {/* Avatar */}
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-extrabold text-sm
                          ${member.role === 'admin' ? 'bg-brand-cream text-brand-primary' : member.role === 'delivery' ? 'bg-green-100 text-green-700' : 'bg-blue-50 text-blue-600'}`}>
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-bold text-brand-dark text-sm">{member.name}</p>
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full
                              ${member.role === 'admin' ? 'bg-brand-cream text-brand-primary' : member.role === 'delivery' ? 'bg-green-100 text-green-700' : 'bg-blue-50 text-blue-600'}`}>
                              {member.role === 'admin' ? '🛡 Admin' : member.role === 'delivery' ? '🛵 Delivery' : '👨‍🍳 Staff'}
                            </span>
                            {!member.is_active && (
                              <span className="text-[10px] font-bold bg-red-50 text-red-400 px-2 py-0.5 rounded-full">Disabled</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-400">
                            @{member.username}
                            {member.branches?.name && (
                              <> · <span className="text-brand-primary">{member.branches.name.replace('New York Shawarma —', '')}</span></>
                            )}
                          </p>
                        </div>
                        {/* Inline actions */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => handleStaffToggle(member)}
                            title={member.is_active ? 'Disable account' : 'Enable account'}
                            className="w-8 h-8 rounded-lg bg-brand-muted flex items-center justify-center active:bg-gray-200"
                          >
                            {member.is_active
                              ? <ShieldCheck size={15} className="text-green-500" />
                              : <ShieldOff   size={15} className="text-gray-400" />
                            }
                          </button>
                          <button
                            onClick={() => setStaffForm({ ...member, pin: '', branch_id: member.branch_id ?? '' })}
                            title="Edit"
                            className="w-8 h-8 rounded-lg bg-brand-muted flex items-center justify-center active:bg-gray-200"
                          >
                            <Pencil size={14} className="text-gray-500" />
                          </button>
                          <button
                            onClick={() => handleStaffDelete(member.id)}
                            title="Delete"
                            className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center active:bg-red-100"
                          >
                            <Trash2 size={14} className="text-red-400" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            </div>
          )}

          {/* ── PROMOS TAB ───────────────────────────────────── */}
          {activeTab === 'promos' && isAdmin && (
            <div className="space-y-4">

              {/* Add / Edit promo form */}
              {promoForm ? (
                <div className="bg-white rounded-2xl p-5 border border-brand-muted shadow-sm space-y-4">
                  <h3 className="font-extrabold text-brand-dark">{promoForm.id ? 'Edit Promo' : 'New Promo'}</h3>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Title *</label>
                    <input
                      value={promoForm.title ?? ''}
                      onChange={e => setPromoForm(p => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. 🎉 Launch Special!"
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Subtitle <span className="normal-case font-normal text-gray-400">(optional)</span></label>
                    <input
                      value={promoForm.subtitle ?? ''}
                      onChange={e => setPromoForm(p => ({ ...p, subtitle: e.target.value }))}
                      placeholder="e.g. Order online and get free delivery this week!"
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Promo Code <span className="normal-case font-normal text-gray-400">(optional, shown to customer)</span></label>
                    <input
                      value={promoForm.code ?? ''}
                      onChange={e => setPromoForm(p => ({ ...p, code: e.target.value.toUpperCase() }))}
                      placeholder="e.g. LAUNCH10"
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold tracking-widest outline-none focus:border-brand-primary transition-colors uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">End Date & Time <span className="normal-case font-normal text-gray-400">(optional — auto-hides when reached)</span></label>
                    <input
                      type="datetime-local"
                      value={promoForm.ends_at ? promoForm.ends_at.slice(0, 16) : ''}
                      onChange={e => setPromoForm(p => ({ ...p, ends_at: e.target.value ? new Date(e.target.value).toISOString() : null }))}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors"
                    />
                    {promoForm.ends_at && new Date(promoForm.ends_at) < new Date() && (
                      <p className="text-red-400 text-xs font-semibold mt-1 pl-1">⚠️ This date is in the past — promo will be hidden.</p>
                    )}
                  </div>

                  {/* Image upload — only available after promo is saved (has an id) */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                      Promo Image <span className="normal-case font-normal text-gray-400">(optional)</span>
                    </label>
                    {promoForm.id ? (
                      <label className="cursor-pointer block">
                        {promoForm.image ? (
                          <div className="relative rounded-2xl overflow-hidden h-36 bg-gray-100">
                            <img src={promoForm.image} alt="Promo" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                              <span className="text-white text-xs font-bold">Tap to change</span>
                            </div>
                          </div>
                        ) : (
                          <div className="h-36 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center gap-2 bg-gray-50 active:bg-gray-100">
                            {promoImgUploading ? (
                              <p className="text-xs text-gray-400 font-semibold animate-pulse">Uploading…</p>
                            ) : (
                              <>
                                <span className="text-2xl">🖼️</span>
                                <p className="text-xs text-gray-400 font-semibold">Tap to upload image</p>
                                <p className="text-[10px] text-gray-300">JPG, PNG or WebP · max 5 MB</p>
                              </>
                            )}
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={e => handlePromoImageUpload(e, promoForm.id)}
                        />
                      </label>
                    ) : (
                      <p className="text-xs text-gray-400 bg-gray-50 rounded-xl px-4 py-3 font-semibold">
                        💡 Save the promo first, then you can add an image.
                      </p>
                    )}
                  </div>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <div
                      onClick={() => setPromoForm(p => ({ ...p, active: !p.active }))}
                      className={`w-10 h-6 rounded-full transition-colors flex items-center px-1 ${promoForm.active !== false ? 'bg-green-500' : 'bg-gray-300'}`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${promoForm.active !== false ? 'translate-x-4' : 'translate-x-0'}`} />
                    </div>
                    <span className="text-sm font-semibold text-brand-dark">Show on homepage immediately</span>
                  </label>

                  {promoError && <p className="text-red-500 text-sm font-semibold bg-red-50 rounded-xl px-4 py-2">{promoError}</p>}

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={handlePromoSave}
                      disabled={promoSaving}
                      className="flex-1 bg-brand-primary text-white font-extrabold rounded-xl py-3 text-sm disabled:opacity-60"
                    >
                      {promoSaving ? 'Saving…' : promoForm.id ? 'Save Changes' : 'Create Promo'}
                    </button>
                    <button
                      onClick={() => { setPromoForm(null); setPromoError('') }}
                      className="px-4 bg-brand-muted rounded-xl font-bold text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setPromoForm({ title: '', subtitle: '', code: '', active: true })}
                  className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-brand-primary/40 rounded-2xl py-4 text-brand-primary font-bold text-sm active:bg-brand-primary/5"
                >
                  <Plus size={16} /> Create New Promo
                </button>
              )}

              {/* Promo list */}
              {promosLoading ? (
                <div className="space-y-3">
                  {[...Array(2)].map((_, i) => <div key={i} className="bg-white rounded-2xl h-24 animate-pulse" />)}
                </div>
              ) : promos.length === 0 ? (
                <div className="text-center py-16">
                  <Tag size={40} className="text-yellow-200 mx-auto mb-3" />
                  <p className="text-gray-400 font-semibold">No promos yet</p>
                  <p className="text-gray-400 text-xs mt-1">Create one to show a banner to customers</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {promos.map(promo => (
                    <div key={promo.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden ${promo.active ? 'border-green-200' : 'border-brand-muted'}`}>
                      {promo.image && (
                        <img src={promo.image} alt={promo.title} className="w-full h-32 object-cover" />
                      )}
                      <div className="p-4 flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-extrabold text-brand-dark text-sm">{promo.title}</p>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${promo.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                              {promo.active ? '🟢 Live' : '⏸ Hidden'}
                            </span>
                          </div>
                          {promo.subtitle && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{promo.subtitle}</p>}
                          {promo.code && (
                            <span className="inline-block mt-1.5 bg-brand-primary/10 text-brand-primary text-xs font-extrabold tracking-widest px-2 py-0.5 rounded-lg">
                              {promo.code}
                            </span>
                          )}
                          {promo.ends_at && (
                            <p className={`text-[11px] mt-1 font-semibold ${new Date(promo.ends_at) < new Date() ? 'text-red-400' : 'text-gray-400'}`}>
                              {new Date(promo.ends_at) < new Date() ? '⏰ Expired' : '⏰ Ends'} {new Date(promo.ends_at).toLocaleString('en-GH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => handlePromoToggle(promo.id, promo.active)}
                            title={promo.active ? 'Hide' : 'Show'}
                            className="w-8 h-8 rounded-lg bg-brand-muted flex items-center justify-center"
                          >
                            {promo.active ? <ToggleRight size={16} className="text-green-600" /> : <ToggleLeft size={16} className="text-gray-400" />}
                          </button>
                          <button
                            onClick={() => setPromoForm(promo)}
                            title="Edit"
                            className="w-8 h-8 rounded-lg bg-brand-muted flex items-center justify-center"
                          >
                            <Pencil size={14} className="text-gray-500" />
                          </button>
                          <button
                            onClick={() => handlePromoDelete(promo.id)}
                            title="Delete"
                            className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center"
                          >
                            <Trash2 size={14} className="text-red-400" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── BRANCHES TAB ─────────────────────────────────── */}
          {activeTab === 'branches' && isAdmin && (
            <div className="space-y-4">

              {branchForm ? (
                <div className="bg-white rounded-2xl p-5 border border-brand-muted shadow-sm space-y-4">
                  <h3 className="font-extrabold text-brand-dark">{branchForm.id ? 'Edit Branch' : 'New Branch'}</h3>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Branch Name *</label>
                    <input value={branchForm.name ?? ''} onChange={e => setBranchForm(p => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. New York Shawarma —Accra Central"
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Slug <span className="normal-case font-normal text-gray-400">(auto-generated if blank)</span></label>
                    <input value={branchForm.slug ?? ''} onChange={e => setBranchForm(p => ({ ...p, slug: e.target.value.toLowerCase().replace(/\s/g, '-') }))}
                      placeholder="e.g. accra-central"
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors" />
                    <p className="text-[11px] text-gray-400 mt-1">Used in the URL: your-site.com?branch=<b>{branchForm.slug || 'slug'}</b></p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Address <span className="normal-case font-normal text-gray-400">(optional)</span></label>
                    <input value={branchForm.address ?? ''} onChange={e => setBranchForm(p => ({ ...p, address: e.target.value }))}
                      placeholder="e.g. 12 High Street, Accra"
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors" />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Phone</label>
                      <input value={branchForm.phone ?? ''} onChange={e => setBranchForm(p => ({ ...p, phone: e.target.value }))}
                        placeholder="024 XXX XXXX"
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">WhatsApp</label>
                      <input value={branchForm.whatsapp ?? ''} onChange={e => setBranchForm(p => ({ ...p, whatsapp: e.target.value }))}
                        placeholder="024 XXX XXXX"
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Delivery Locations</label>
                    <div className="space-y-2 mb-2">
                      {(branchForm.delivery_locations ?? []).map((loc, i) => (
                        <div key={i} className="flex items-center gap-2 bg-brand-cream rounded-xl px-3 py-2">
                          <span className="flex-1 text-sm font-semibold text-brand-dark">{loc}</span>
                          <button onClick={() => setBranchForm(p => ({ ...p, delivery_locations: p.delivery_locations.filter((_, j) => j !== i) }))}
                            className="text-red-400 font-bold text-sm">✕</button>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={newLocation}
                        onChange={e => setNewLocation(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && newLocation.trim()) {
                            setBranchForm(p => ({ ...p, delivery_locations: [...(p.delivery_locations ?? []), newLocation.trim()] }))
                            setNewLocation('')
                          }
                        }}
                        placeholder="e.g. Pickup, East Legon, Tema…"
                        className="flex-1 border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors"
                      />
                      <button
                        onClick={() => { if (newLocation.trim()) { setBranchForm(p => ({ ...p, delivery_locations: [...(p.delivery_locations ?? []), newLocation.trim()] })); setNewLocation('') }}}
                        className="px-4 bg-brand-primary text-white font-extrabold rounded-xl text-sm"
                      >+ Add</button>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1">Type a location and press Enter or tap + Add. Customers see this dropdown when ordering.</p>
                  </div>

                  {/* SMS Recipients */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                      Extra SMS Recipients <span className="normal-case font-normal text-gray-400">(branch supervisor, manager, etc.)</span>
                    </label>
                    <div className="space-y-2 mb-2">
                      {(branchForm.sms_recipients ?? []).map((phone, i) => (
                        <div key={i} className="flex items-center gap-2 bg-brand-cream rounded-xl px-3 py-2">
                          <span className="flex-1 text-sm font-semibold text-brand-dark">📱 {phone}</span>
                          <button onClick={() => setBranchForm(p => ({ ...p, sms_recipients: p.sms_recipients.filter((_, j) => j !== i) }))}
                            className="text-red-400 font-bold text-sm">✕</button>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="tel"
                        value={newSmsPhone}
                        onChange={e => setNewSmsPhone(e.target.value)}
                        placeholder="024 XXX XXXX"
                        className="flex-1 border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors"
                        onKeyDown={e => {
                          if (e.key === 'Enter' && newSmsPhone.trim()) {
                            setBranchForm(p => ({ ...p, sms_recipients: [...(p.sms_recipients ?? []), newSmsPhone.trim()] }))
                            setNewSmsPhone('')
                          }
                        }}
                      />
                      <button
                        onClick={() => {
                          if (newSmsPhone.trim()) {
                            setBranchForm(p => ({ ...p, sms_recipients: [...(p.sms_recipients ?? []), newSmsPhone.trim()] }))
                            setNewSmsPhone('')
                          }
                        }}
                        className="px-4 bg-brand-primary text-white font-extrabold rounded-xl text-sm"
                      >+ Add</button>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1">These numbers receive an SMS alert for every new order at this branch. CEO phone is set in Vercel env (OWNER_PHONES).</p>
                  </div>

                  {/* Business Hours */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Business Hours</label>
                    <div className="space-y-2">
                      {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day, i) => {
                        const hours = (branchForm.business_hours ?? []).find(h => h.day === i) ?? { day: i, open: '08:00', close: '22:00', closed: false }
                        const update = (field, val) => {
                          const current = branchForm.business_hours ?? Array.from({length:7},(_,d)=>({day:d,open:'08:00',close:'22:00',closed:false}))
                          const updated = current.map(h => h.day === i ? {...h,[field]:val} : h)
                          if (!updated.find(h => h.day === i)) updated.push({...hours,[field]:val})
                          setBranchForm(p => ({...p, business_hours: updated}))
                        }
                        return (
                          <div key={i} className="flex items-center gap-2">
                            <span className="w-8 text-xs font-bold text-gray-500">{day}</span>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input type="checkbox" checked={!hours.closed} onChange={e => update('closed', !e.target.checked)} className="accent-brand-primary" />
                              <span className="text-xs text-gray-500">Open</span>
                            </label>
                            {!hours.closed && <>
                              <input type="time" value={hours.open} onChange={e => update('open', e.target.value)}
                                className="border border-gray-200 rounded-lg px-2 py-1 text-xs font-semibold outline-none focus:border-brand-primary" />
                              <span className="text-xs text-gray-400">–</span>
                              <input type="time" value={hours.close} onChange={e => update('close', e.target.value)}
                                className="border border-gray-200 rounded-lg px-2 py-1 text-xs font-semibold outline-none focus:border-brand-primary" />
                            </>}
                            {hours.closed && <span className="text-xs text-red-400 font-semibold">Closed</span>}
                          </div>
                        )
                      })}
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1">Outside these hours customers see a "We are closed" screen.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Sort Order <span className="normal-case font-normal text-gray-400">(lower = first)</span></label>
                    <input type="number" value={branchForm.sort_order ?? 0} onChange={e => setBranchForm(p => ({ ...p, sort_order: e.target.value }))}
                      className="w-24 border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-brand-primary transition-colors" />
                  </div>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <div onClick={() => setBranchForm(p => ({ ...p, is_active: !p.is_active }))}
                      className={`w-10 h-6 rounded-full transition-colors flex items-center px-1 ${branchForm.is_active !== false ? 'bg-green-500' : 'bg-gray-300'}`}>
                      <div className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${branchForm.is_active !== false ? 'translate-x-4' : 'translate-x-0'}`} />
                    </div>
                    <span className="text-sm font-semibold text-brand-dark">Branch is active (visible to customers)</span>
                  </label>

                  {branchError && <p className="text-red-500 text-sm font-semibold bg-red-50 rounded-xl px-4 py-2">{branchError}</p>}

                  <div className="flex gap-2 pt-1">
                    <button onClick={handleBranchSave} disabled={branchSaving}
                      className="flex-1 bg-brand-primary text-white font-extrabold rounded-xl py-3 text-sm disabled:opacity-60">
                      {branchSaving ? 'Saving…' : branchForm.id ? 'Save Changes' : 'Create Branch'}
                    </button>
                    <button onClick={() => { setBranchForm(null); setBranchError(''); setNewLocation('') }}
                      className="px-4 bg-brand-muted rounded-xl font-bold text-sm">Cancel</button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setBranchForm({ name: '', slug: '', address: '', phone: '', whatsapp: '', delivery_locations: [], sms_recipients: [], is_active: true, sort_order: 0 })}
                  className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-blue-300 rounded-2xl py-4 text-blue-500 font-bold text-sm active:bg-blue-50">
                  <Plus size={16} /> Add New Branch
                </button>
              )}

              {/* Branch list */}
              {branches.length === 0 ? (
                <div className="text-center py-16">
                  <MapPin size={40} className="text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-400 font-semibold">No branches yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {branches.map(branch => (
                    <div key={branch.id} className={`bg-white rounded-2xl p-4 border shadow-sm ${branch.is_active ? 'border-green-200' : 'border-brand-muted opacity-60'}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-extrabold text-brand-dark text-sm">{branch.name}</p>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${branch.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                              {branch.is_active ? '🟢 Active' : '⏸ Inactive'}
                            </span>
                          </div>
                          {branch.address && <p className="text-xs text-gray-400 mt-0.5">📍 {branch.address}</p>}
                          {branch.phone && <p className="text-xs text-gray-400">📞 {branch.phone}</p>}
                          {(branch.delivery_locations ?? []).length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {branch.delivery_locations.map((loc, i) => (
                                <span key={i} className="bg-brand-cream text-brand-dark text-[10px] font-bold px-2 py-0.5 rounded-lg">{loc}</span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button onClick={() => handleBranchToggle(branch.id, branch.is_active)} title={branch.is_active ? 'Deactivate' : 'Activate'}
                            className="w-8 h-8 rounded-lg bg-brand-muted flex items-center justify-center">
                            {branch.is_active ? <ToggleRight size={16} className="text-green-600" /> : <ToggleLeft size={16} className="text-gray-400" />}
                          </button>
                          <button onClick={() => { setBranchForm(branch); setNewLocation('') }} title="Edit"
                            className="w-8 h-8 rounded-lg bg-brand-muted flex items-center justify-center">
                            <Pencil size={14} className="text-gray-500" />
                          </button>
                          <button onClick={() => handleBranchDelete(branch.id)} title="Delete"
                            className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                            <Trash2 size={14} className="text-red-400" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      <OrderModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusChange={handleStatusChange}
        onAddTime={handleAddTime}
      />

      {menuForm && (
        <MenuItemModal
          item={menuForm}
          categories={categories}
          branches={branches}
          onSave={handleMenuSave}
          onClose={() => setMenuForm(null)}
          saving={formSaving}
        />
      )}

      {staffForm && (
        <StaffFormModal
          item={staffForm}
          branches={branches}
          onSave={handleStaffSave}
          onClose={() => setStaffForm(null)}
          saving={staffSaving}
        />
      )}
    </>
  )
}
