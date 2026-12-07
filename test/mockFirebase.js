// In-memory stand-in for firebase/firestore, firebase/auth and ../src/firebase. Test only.
import { vi } from 'vitest'
export const store = new Map() // 'users/u1/days/2027-01-05' -> data
const listeners = new Set()
const key = (r) => r.__path
const notify = () => listeners.forEach((fn) => fn())
const merge = (a = {}, b = {}) => {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) {
    if (v && v.__del) delete out[k]
    else if (v && v.__union) out[k] = [...new Set([...(out[k] || []), ...v.vals])]
    else if (v && v.__remove) out[k] = (out[k] || []).filter((x) => !v.vals.includes(x))
    else if (v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype) out[k] = merge(out[k], v)
    else out[k] = v
  }
  return out
}
const snapOf = (path) => ({ id: path.split('/').pop(), exists: () => store.has(path), data: () => store.get(path), metadata: { fromCache: false, hasPendingWrites: false } })

vi.mock('firebase/firestore', () => {
  class Timestamp { constructor(ms) { this.ms = ms } toMillis() { return this.ms } toDate() { return new Date(this.ms) } static now() { return new Timestamp(Date.now()) } static fromMillis(m) { return new Timestamp(m) } }
  return {
    Timestamp,
    doc: (_db, ...p) => ({ __path: p.join('/'), id: p[p.length - 1] }),
    collection: (_db, ...p) => ({ __col: p.join('/') }),
    serverTimestamp: () => Timestamp.now(),
    deleteField: () => ({ __del: true }),
    arrayUnion: (...vals) => ({ __union: true, vals }),
    arrayRemove: (...vals) => ({ __remove: true, vals }),
    initializeFirestore: () => ({}), persistentLocalCache: () => ({}), persistentMultipleTabManager: () => ({}),
    getDoc: async (r) => snapOf(key(r)),
    setDoc: async (r, data) => { store.set(key(r), merge(store.get(key(r)), data)); notify() },
    deleteDoc: async (r) => { store.delete(key(r)); notify() },
    getDocs: async (c) => ({ docs: [...store.keys()].filter((k) => k.startsWith(c.__col + '/') && k.split('/').length === c.__col.split('/').length + 1).map((k) => snapOf(k)), forEach(fn) { this.docs.forEach(fn) } }),
    onSnapshot: (r, _opts, cb) => {
      if (typeof _opts === 'function') cb = _opts
      const run = () => {
        if (r.__col) { const docs = [...store.keys()].filter((k) => k.startsWith(r.__col + '/')).map((k) => snapOf(k)); cb({ docs, forEach: (fn) => docs.forEach(fn), metadata: { fromCache: false } }) }
        else cb(snapOf(key(r)))
      }
      listeners.add(run); queueMicrotask(run)
      return () => listeners.delete(run)
    },
  }
})
vi.mock('firebase/auth', () => ({ signOut: vi.fn(), getAuth: () => ({}), onAuthStateChanged: () => () => {}, GoogleAuthProvider: class {} }))
vi.mock('../src/firebase', () => ({ auth: {}, db: {}, app: {}, configured: true, getStorageLazy: async () => ({}) }))
vi.mock('../src/hooks/useAuth', () => ({ useAuth: () => ({ user: { uid: 'u1' }, ready: true }), AuthProvider: ({ children }) => children }))
export const notifyAll = () => notify()
