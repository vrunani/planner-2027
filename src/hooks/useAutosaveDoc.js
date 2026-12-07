import { useCallback, useEffect, useRef, useState } from 'react'
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from './useAuth'
import { deepMerge, mirrorRead, mirrorWrite, toRemote } from '../lib/data'
import { markDirty } from '../lib/dirty'

export const DELAY = 600
const MIRROR_DELAY = 400
const refOf = (uid, path) => (path ? doc(db, 'users', uid, ...path.split('/')) : doc(db, 'users', uid))

/**
 * Live users/{uid}/{path} document with auto-save (600 ms debounce, merge).
 * path = '' means the user doc itself.
 *
 * - Changes made on another device or tab appear here within a second or two.
 *   They are held back while you have unsent edits, so typing is never overwritten.
 * - The localStorage copy is written 400 ms after the last keystroke, not on every one.
 * - options.seed(uid): data to show when the doc does not exist yet. It is written with the first edit.
 * - saveState: 'idle' | 'saving' | 'saved'. It stays 'saving' while offline, until the server confirms.
 */
export function useAutosaveDoc(path, { seed } = {}) {
  const { user } = useAuth()
  const uid = user.uid
  const [state, setState] = useState({ path: null, data: {}, loading: true, error: '' })
  const [saveError, setSaveError] = useState('')
  const [saveState, setSaveState] = useState('idle')
  const [attempt, setAttempt] = useState(0)
  const dataRef = useRef({})
  const pending = useRef(null) // { path, patch, timer }
  const inflight = useRef(0)
  const seedRef = useRef(null)
  const readyPath = useRef(null)
  const mirrorTimer = useRef(null)
  const mirrorPath = useRef(undefined) // undefined = nothing to mirror ('' is the user doc)
  const fadeTimer = useRef(null)

  const runMirror = useCallback(() => {
    clearTimeout(mirrorTimer.current)
    if (mirrorPath.current !== undefined) mirrorWrite(uid, mirrorPath.current, dataRef.current)
    mirrorPath.current = undefined
  }, [uid])
  const queueMirror = useCallback((p) => {
    mirrorPath.current = p
    clearTimeout(mirrorTimer.current)
    mirrorTimer.current = setTimeout(runMirror, MIRROR_DELAY)
  }, [runMirror])

  const write = useCallback((p, patch) => {
    const body = p ? { ...toRemote(patch), updatedAt: serverTimestamp() } : toRemote(patch)
    markDirty()
    inflight.current += 1
    clearTimeout(fadeTimer.current)
    setSaveState('saving')
    // Not awaited by the UI: offline writes only resolve after the server confirms them.
    setDoc(refOf(uid, p), body, { merge: true })
      .then(() => {
        setSaveError('')
        inflight.current -= 1
        if (!inflight.current && !pending.current) {
          setSaveState('saved')
          fadeTimer.current = setTimeout(() => setSaveState('idle'), 2500)
        }
      })
      .catch((e) => {
        inflight.current -= 1
        console.error(e)
        setSaveState('idle')
        setSaveError('Could not save. Check your connection and Firebase rules.')
      })
  }, [uid])

  const flush = useCallback(() => {
    const job = pending.current
    if (!job) return
    clearTimeout(job.timer)
    pending.current = null
    write(job.path, job.patch)
  }, [write])

  useEffect(() => {
    let alive = true
    let got = false
    let wait = null
    readyPath.current = null
    seedRef.current = null
    setSaveError('')
    setState({ path, data: {}, loading: true, error: '' })

    const done = (data, error = '') => {
      if (!alive) return
      got = true
      dataRef.current = data
      if (!error) readyPath.current = path
      setState({ path, data, loading: false, error })
    }
    const fail = () => {
      const local = mirrorRead(uid, path)
      if (local) return done(local)
      done({}, 'Could not load this page. Connect to the internet and try again.')
    }

    const unsub = onSnapshot(refOf(uid, path), { includeMetadataChanges: true }, async (snap) => {
      if (!alive) return
      const { fromCache, hasPendingWrites } = snap.metadata
      if (!got) {
        if (snap.exists()) { clearTimeout(wait); return done(snap.data()) }
        // A "missing" answer from the cache proves nothing. Wait for the server,
        // otherwise a blank page could overwrite saved data.
        if (fromCache) {
          clearTimeout(wait)
          wait = setTimeout(() => { if (alive && !got) fail() }, 4000)
          return
        }
        clearTimeout(wait)
        got = true // the server confirmed the doc is new; stop other snapshots racing the seed
        try {
          const seeded = seed ? await seed(uid) : null
          seedRef.current = seeded
          done(seeded || {})
        } catch (e) {
          console.warn(e)
          done({})
        }
        return
      }
      // Later snapshots are changes from other devices. Never overwrite unsent edits.
      if (hasPendingWrites || pending.current || !snap.exists()) return
      const incoming = snap.data()
      if (JSON.stringify(incoming) === JSON.stringify(dataRef.current)) return
      dataRef.current = incoming
      setState({ path, data: incoming, loading: false, error: '' })
      mirrorWrite(uid, path, incoming)
    }, (e) => {
      console.warn(e)
      clearTimeout(wait)
      if (!got) fail()
    })

    const leaving = () => { flush(); runMirror() }
    const hidden = () => document.visibilityState === 'hidden' && leaving()
    window.addEventListener('pagehide', leaving)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      alive = false
      clearTimeout(wait)
      unsub()
      window.removeEventListener('pagehide', leaving)
      document.removeEventListener('visibilitychange', hidden)
      leaving()
    }
    // seed depends only on path
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, uid, flush, runMirror, attempt])

  /**
   * patch: nested object, merged into the doc.
   * now: write at once (used for arrayUnion / arrayRemove).
   * apply(data): local result, needed when the patch holds Firestore sentinels.
   */
  const save = useCallback((patch, { now = false, apply } = {}) => {
    if (readyPath.current !== path) return
    const full = seedRef.current ? deepMerge(seedRef.current, patch, true) : patch
    seedRef.current = null
    const next = apply ? apply(dataRef.current) : deepMerge(dataRef.current, patch)
    dataRef.current = next
    setState((s) => ({ ...s, data: next }))
    queueMirror(path)
    if (now) {
      flush()
      write(path, full)
      return
    }
    clearTimeout(fadeTimer.current)
    setSaveState('saving')
    const job = pending.current
    if (job) clearTimeout(job.timer)
    pending.current = {
      path,
      patch: job ? deepMerge(job.patch, full, true) : full,
      timer: setTimeout(flush, DELAY),
    }
  }, [path, flush, write, queueMirror])

  const stale = state.path !== path
  return {
    data: stale ? {} : state.data,
    loading: stale || state.loading,
    error: stale ? '' : state.error,
    saveError,
    saveState: stale ? 'idle' : saveState,
    save,
    retry: () => setAttempt((n) => n + 1),
  }
}
