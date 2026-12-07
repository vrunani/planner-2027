// In-memory Firestore for browser testing only. Seed with window.__SEED = { 'users/u1/days/2027-03-05': {...} }
const store = new Map(Object.entries(window.__SEED || {}))
const listeners = new Set()
export class Timestamp { constructor(ms) { this.ms = ms } toMillis() { return this.ms } toDate() { return new Date(this.ms) } static now() { return new Timestamp(Date.now()) } static fromMillis(m) { return new Timestamp(m) } }
const isPlain = (v) => v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype
const merge = (a = {}, b = {}) => {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) {
    if (v && v.__del) delete out[k]
    else if (v && v.__union) out[k] = [...new Set([...(out[k] || []), ...v.vals])]
    else if (v && v.__remove) out[k] = (out[k] || []).filter((x) => !v.vals.includes(x))
    else if (isPlain(v)) out[k] = merge(out[k], v)
    else out[k] = v
  }
  return out
}
const notify = () => listeners.forEach((fn) => fn())
const snapOf = (path) => ({ id: path.split('/').pop(), exists: () => store.has(path), data: () => store.get(path), metadata: { fromCache: false, hasPendingWrites: false } })
export const doc = (_d, ...p) => ({ __path: p.join('/') })
export const collection = (_d, ...p) => ({ __col: p.join('/') })
export const serverTimestamp = () => Timestamp.now()
export const deleteField = () => ({ __del: true })
export const arrayUnion = (...vals) => ({ __union: true, vals })
export const arrayRemove = (...vals) => ({ __remove: true, vals })
export const initializeFirestore = () => ({})
export const persistentLocalCache = () => ({})
export const persistentMultipleTabManager = () => ({})
export const getDoc = async (r) => snapOf(r.__path)
export const setDoc = async (r, data) => { store.set(r.__path, merge(store.get(r.__path), data)); notify() }
export const deleteDoc = async (r) => { store.delete(r.__path); notify() }
const colDocs = (c) => [...store.keys()].filter((k) => k.startsWith(c.__col + '/') && k.split('/').length === c.__col.split('/').length + 1).map(snapOf)
export const getDocs = async (c) => { const docs = colDocs(c); return { docs, forEach: (fn) => docs.forEach(fn) } }
export const onSnapshot = (r, a, b) => {
  const cb = typeof a === 'function' ? a : b
  const run = () => { if (r.__col) { const docs = colDocs(r); cb({ docs, forEach: (fn) => docs.forEach(fn), metadata: { fromCache: false } }) } else cb(snapOf(r.__path)) }
  listeners.add(run); queueMicrotask(run)
  return () => listeners.delete(run)
}
