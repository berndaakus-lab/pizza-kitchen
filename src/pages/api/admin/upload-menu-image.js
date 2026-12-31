// POST /api/admin/upload-menu-image
// Accepts multipart form: { menuItemId, file }
// Uploads to menu-images bucket and returns the public URL.
// The caller is responsible for saving the URL to the menu_items row.

import { createClient } from '@supabase/supabase-js'
import { requireStaff } from '../../../lib/server/session'
import formidable from 'formidable'
import fs from 'fs'

export const config = { api: { bodyParser: false } }

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  if (!(await requireStaff(req, res, ['admin']))) return

  const form = formidable({ maxFileSize: 4 * 1024 * 1024 })
  let fields, files
  try {
    ;[fields, files] = await form.parse(req)
  } catch {
    return res.status(400).json({ message: 'File too large or invalid (max 4 MB).' })
  }

  const menuItemId = Array.isArray(fields.menuItemId) ? fields.menuItemId[0] : fields.menuItemId
  const file = Array.isArray(files.file) ? files.file[0] : files.file

  if (!menuItemId || !file) return res.status(400).json({ message: 'Missing menuItemId or file.' })

  const ext = file.originalFilename?.split('.').pop()?.toLowerCase() ?? 'jpg'
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    return res.status(400).json({ message: 'Only JPG, PNG, or WebP images are allowed.' })
  }

  // A new file each time: other branches may still point at the old photo.
  const path = `menu-items/${menuItemId}-${Date.now()}.${ext}`
  const buffer = fs.readFileSync(file.filepath)

  const { error: uploadErr } = await supabase.storage
    .from('menu-images')
    .upload(path, buffer, {
      contentType: file.mimetype ?? 'image/jpeg',
      upsert: true,
    })

  if (uploadErr) {
    console.error('[upload-menu-image] storage error:', uploadErr.message)
    return res.status(500).json({ message: uploadErr.message })
  }

  const { data: { publicUrl } } = supabase.storage
    .from('menu-images')
    .getPublicUrl(path)

  const imageUrl = `${publicUrl}?v=${Date.now()}`

  const { error: dbErr } = await supabase
    .from('menu_items')
    .update({ image: imageUrl })
    .eq('id', menuItemId)

  if (dbErr) {
    console.error('[upload-menu-image] db error:', dbErr.message)
    return res.status(500).json({ message: dbErr.message })
  }

  return res.status(200).json({ ok: true, imageUrl })
}
