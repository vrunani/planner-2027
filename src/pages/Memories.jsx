import { useCallback, useEffect, useRef, useState } from 'react'
import { collection, deleteDoc, doc, onSnapshot, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../hooks/useAuth'
import { DELAY } from '../hooks/useAutosaveDoc'
import Page from '../components/Page'
import Art from '../components/Art'
import { PlusIcon } from '../components/Icons'
import { ART } from '../lib/art'
import { mirrorRead, mirrorWrite } from '../lib/data'
import { compressImage } from '../lib/image'
import { friendly } from '../lib/errors'
import { bust, putImage, removeFile } from '../lib/storage'
import { pad } from '../lib/dates'

export const SLOT_COUNT = 42
const SLOTS = Array.from({ length: SLOT_COUNT }, (_, i) => i + 1)
const idOf = (n) => `slot_${pad(n)}`
const TILT = [-4, 3, -2, 2, -3, 4, -2]
const DROP = [0, 3, 5, 6, 5, 3, 0]
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length
const dateText = (t) => (t?.toDate ? t.toDate().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

export default function Memories() {
  const { user } = useAuth()
  const uid = user.uid
  const [slots, setSlots] = useState(null) // n -> data, null (empty) or undefined (unknown)
  const [uploading, setUploading] = useState({})
  const [note, setNote] = useState('')
  const [chooser, setChooser] = useState(null) // slot number
  const [full, setFull] = useState(null) // file waiting for a slot
  const pickFile = useRef(null)
  const pickCamera = useRef(null)
  const pickMany = useRef(null)
  const target = useRef(null)
  const timers = useRef({})
  const reserved = useRef(new Set())

  // One listener for the whole wall. It reads only the photos that exist (not 42 slots)
  // and afterwards only what changed, so a visit costs a handful of reads.
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users', uid, 'memories'), (snap) => {
      setSlots((prev) => {
        const next = Object.fromEntries(SLOTS.map((n) => [n, null]))
        snap.forEach((d) => {
          const n = Number(/^slot_(\d+)$/.exec(d.id)?.[1])
          if (!next.hasOwnProperty(n)) return
          const data = d.data()
          // Keep a caption you are still typing.
          next[n] = timers.current[n] && prev?.[n] ? { ...data, caption: prev[n].caption } : data
        })
        return next
      })
      setNote((cur) => (cur.startsWith('Some photos') ? '' : cur))
    }, (e) => {
      console.warn(e)
      setSlots(Object.fromEntries(SLOTS.map((n) => [n, mirrorRead(uid, `memories/${idOf(n)}`) || undefined])))
      setNote('Some photos could not load. Connect to the internet and reload.')
    })
    return unsub
  }, [uid])

  // Write any waiting captions when leaving the page.
  useEffect(() => {
    const flush = () => Object.values(timers.current).forEach((job) => job.run())
    window.addEventListener('pagehide', flush)
    return () => { window.removeEventListener('pagehide', flush); flush() }
  }, [])

  const write = useCallback((n, data) => setDoc(doc(db, 'users', uid, 'memories', idOf(n)), data, { merge: true }), [uid])

  const setCaption = (n, value) => {
    if (words(value) > 5 || value.length > 60) return
    setSlots((s) => {
      const next = { ...s[n], caption: value }
      mirrorWrite(uid, `memories/${idOf(n)}`, next)
      return { ...s, [n]: next }
    })
    clearTimeout(timers.current[n]?.timer)
    const run = () => {
      clearTimeout(timers.current[n]?.timer)
      delete timers.current[n]
      write(n, { caption: value }).catch(() => setNote('Could not save the caption.'))
    }
    timers.current[n] = { run, timer: setTimeout(run, DELAY) }
  }

  const upload = async (n, file) => {
    reserved.current.add(n)
    setUploading((u) => ({ ...u, [n]: true }))
    setNote('')
    try {
      const blob = await compressImage(file)
      const storagePath = `users/${uid}/memories/${idOf(n)}.jpg`
      const photoUrl = await putImage(storagePath, blob)
      const base = { slot: n, photoUrl, storagePath }
      const isNew = !slots[n]
      write(n, { ...base, ...(isNew ? { caption: '' } : {}), uploadedAt: serverTimestamp() })
        .catch(() => setNote('Could not save the photo details.'))
      setSlots((s) => {
        const next = { caption: '', ...s[n], ...base, uploadedAt: Timestamp.now() }
        mirrorWrite(uid, `memories/${idOf(n)}`, next)
        return { ...s, [n]: next }
      })
    } catch (e) {
      console.error(e)
      setNote(friendly(e, 'Photo upload failed. Please try again.'))
    } finally {
      reserved.current.delete(n)
      setUploading((u) => ({ ...u, [n]: false }))
    }
  }

  const remove = (n) => {
    const m = slots[n]
    if (!m || !window.confirm(`Remove photo ${n}? This cannot be undone.`)) return
    setSlots((s) => ({ ...s, [n]: null }))
    mirrorWrite(uid, `memories/${idOf(n)}`, null)
    deleteDoc(doc(db, 'users', uid, 'memories', idOf(n))).catch(() => setNote('Could not remove the photo. Try again online.'))
    if (m.storagePath) removeFile(m.storagePath).catch(() => {}) // the file may already be gone
  }

  const choose = (input) => {
    target.current = chooser
    setChooser(null)
    input.current.click()
  }
  const onPicked = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (file && target.current) upload(target.current, file)
  }
  const onMany = (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    const empty = SLOTS.filter((n) => slots[n] === null && !reserved.current.has(n))
    for (const file of files) {
      if (!empty.length) { setFull(file); break }
      const [n] = empty.splice(Math.floor(Math.random() * empty.length), 1)
      upload(n, file)
    }
  }

  const A = ART.memories
  const rows = Array.from({ length: SLOT_COUNT / 7 }, (_, r) => SLOTS.slice(r * 7, r * 7 + 7))
  return (
    <Page name="memories">
      <main className="page">
        <div className="head">
          <div><button className="addmain" disabled={!slots} onClick={() => pickMany.current.click()}><b><PlusIcon size={14} /></b> add photos</button></div>
          <div className="mid"><div className="title">Memories</div><div className="sub">Capture the little moments</div></div>
          <div className="r"><Art svg={A[0]} /><Art svg={A[1]} /></div>
        </div>
        {!slots && <div className="status">loading...</div>}
        {note && <div className="status err" role="alert">{note}</div>}
        <div className="wall">
          {rows.map((row, r) => (
            <div key={r} className="row">
              <Art svg={A[2]} />
              <div className="line">
                {row.map((n, i) => {
                  const m = slots?.[n]
                  const rot = TILT[(i + r * 2) % 7]
                  return (
                    <div key={n} className="pol" style={{ marginTop: DROP[i], '--r': `${rot}deg` }}>
                      <span className="pin" />
                      <div className="frame">
                        <button type="button" className={'ph' + (m ? ' filled' : '')} disabled={!slots || slots[n] === undefined || uploading[n]}
                          onClick={() => setChooser(n)} aria-label={m ? `Open photo ${n}` : `Add photo ${n}`} title={m ? dateText(m.uploadedAt) : ''}>
                          {m && <img src={bust(m)} alt={m.caption || `Memory ${n}`} loading="lazy" />}
                          {uploading[n] ? <span className="up">uploading...</span> : !m && <span className="add"><PlusIcon size={18} /></span>}
                        </button>
                        <input className="cap bare" value={m?.caption || ''} disabled={!m} maxLength={60}
                          placeholder={m ? 'caption' : ''} title="Up to 5 words" aria-label={`Caption ${n}`}
                          onChange={(e) => setCaption(n, e.target.value)} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="foot">
          <Art svg={A[3]} />
          <div className="bubble"><div className="bub">Good times...<br />forever <Art svg={A[4]} /></div><Art svg={A[5]} /></div>
        </div>
        <input ref={pickFile} type="file" accept="image/*" onChange={onPicked} />
        <input ref={pickCamera} type="file" accept="image/*" capture="environment" onChange={onPicked} />
        <input ref={pickMany} type="file" accept="image/*" multiple onChange={onMany} />
      </main>

      {chooser && (
        <Modal title={`photo ${chooser}`} onClose={() => setChooser(null)}>
          {slots?.[chooser] && (
            <figure className="bigphoto">
              <img src={bust(slots[chooser])} alt={slots[chooser].caption || `Memory ${chooser}`} />
              <figcaption>{[slots[chooser].caption, dateText(slots[chooser].uploadedAt)].filter(Boolean).join(' · ')}</figcaption>
            </figure>
          )}
          <button onClick={() => choose(pickFile)}>{slots?.[chooser] ? 'replace from device' : 'choose from device'}</button>
          <button onClick={() => choose(pickCamera)}>take a photo</button>
          {slots?.[chooser] && <button className="danger" onClick={() => { const n = chooser; setChooser(null); remove(n) }}>remove photo</button>}
        </Modal>
      )}
      {full && (
        <Modal title="all slots are full" onClose={() => setFull(null)}>
          <p>Pick a photo to replace.</p>
          <div className="picker">
            {SLOTS.map((n) => (
              <button key={n} aria-label={`Replace slot ${n}`} onClick={() => { upload(n, full); setFull(null) }}>
                {slots[n] && <img src={bust(slots[n])} alt="" />}<span>{n}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </Page>
  )
}

function Modal({ title, children, onClose }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
        <button onClick={onClose}>cancel</button>
      </div>
    </div>
  )
}
