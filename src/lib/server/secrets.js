// Password and PIN hashing (bcrypt, compatible with pgcrypto's crypt()).
import bcrypt from 'bcryptjs'
import { db } from './db'

const BCRYPT_HASH = /^\$2[aby]\$\d\d\$.{53}$/

export function hashSecret(plain) {
  return bcrypt.hash(String(plain), 10)
}

// Checks `plain` against the value stored in table.column for row `id`.
// Rows saved before hashing still hold plain text: a correct login upgrades
// them in place. The security migration hashes all of them at once.
export async function verifySecret(plain, stored, { table, column, id }) {
  if (!stored || !plain) return false
  if (BCRYPT_HASH.test(stored)) return bcrypt.compare(String(plain), stored)
  if (String(plain) !== stored) return false
  await db.from(table).update({ [column]: await hashSecret(plain) }).eq('id', id)
  return true
}
