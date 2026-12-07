import { deleteField, Timestamp } from 'firebase/firestore'

/** Marker for "remove this field". */
export const DEL = '__delete__'

export const isPlain = (v) => v !== null && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype

/** Same result as setDoc merge: maps merge, everything else is replaced. */
export function deepMerge(base, patch, keepDel = false) {
  const out = { ...(base || {}) }
  for (const [k, v] of Object.entries(patch)) {
    if (v === DEL && !keepDel) delete out[k]
    else if (isPlain(v)) out[k] = deepMerge(isPlain(out[k]) ? out[k] : {}, v, keepDel)
    else out[k] = v
  }
  return out
}

export function toRemote(patch) {
  if (patch === DEL) return deleteField()
  if (!isPlain(patch)) return patch
  return Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, toRemote(v)]))
}

const key = (uid, path) => `planner:${uid}:${path}`
export function mirrorWrite(uid, path, data) {
  try {
    if (data === null) localStorage.removeItem(key(uid, path))
    // JSON.stringify calls toJSON first, so read the raw value from `this`.
    else localStorage.setItem(key(uid, path), JSON.stringify(data, function (k, v) {
      const raw = this[k]
      return raw instanceof Timestamp ? { __ts: raw.toMillis() } : v
    }))
  } catch { /* storage full or blocked */ }
}
export function mirrorRead(uid, path) {
  try {
    const raw = localStorage.getItem(key(uid, path))
    return raw ? JSON.parse(raw, (k, v) => (v && v.__ts !== undefined ? Timestamp.fromMillis(v.__ts) : v)) : null
  } catch { return null }
}

export const uid4 = (prefix) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
