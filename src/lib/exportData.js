import { collection, doc, getDoc, getDocs, Timestamp } from 'firebase/firestore'
import { db } from '../firebase'

export const COLLECTIONS = ['days', 'weeks', 'study', 'habits', 'finance', 'moods', 'relationship', 'canvases', 'lists', 'memories', 'meta']

function plain(v) {
  if (v instanceof Timestamp) return v.toDate().toISOString()
  if (Array.isArray(v)) return v.map(plain)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]))
  return v
}

/** Reads every collection once and returns one JSON-friendly object. */
export async function exportAll(uid) {
  const root = await getDoc(doc(db, 'users', uid))
  const out = { app: 'planner-2027', exportedAt: new Date().toISOString(), user: root.exists() ? plain(root.data()) : null, collections: {} }
  for (const name of COLLECTIONS) {
    const snap = await getDocs(collection(db, 'users', uid, name))
    out.collections[name] = Object.fromEntries(snap.docs.map((d) => [d.id, plain(d.data())]))
  }
  return out
}

export function downloadJSON(data, filename) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
