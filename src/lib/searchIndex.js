import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { MONTHS, longDate, parseISO } from './dates'
import { lastDirty } from './dirty'

const TTL = 5 * 60 * 1000 // reused until you save something, or after 5 minutes (other devices)
const cache = new Map() // uid -> { at, entries }
const monthOf = (period) => Number(String(period).split('-')[1]) || 1
const cap = (s) => s[0].toUpperCase() + s.slice(1)

/** Text from every planner page, as { kind, label, to, text }. */
export async function loadEntries(uid, force = false) {
  const hit = cache.get(uid)
  if (!force && hit && hit.at > lastDirty() && Date.now() - hit.at < TTL) return hit.entries
  const startedAt = Date.now()
  const read = async (name) => (await getDocs(collection(db, 'users', uid, name))).docs.map((d) => [d.id, d.data()])
  const [days, weeks, study, lists, memories, canvases, relationship] = await Promise.all(
    ['days', 'weeks', 'study', 'lists', 'memories', 'canvases', 'relationship'].map(read))
  const out = []
  const add = (kind, label, to, ...parts) => {
    const text = parts.flat().filter((p) => typeof p === 'string' && p.trim()).join(' · ')
    if (text) out.push({ kind, label, to, text })
  }

  for (const [id, d] of days) {
    add('daily', longDate(id), `/day/${id}`, d.priorities, (d.todos || []).map((t) => t.text), d.notes, Object.values(d.schedule || {}))
  }
  for (const [id, d] of weeks) {
    add('weekly', `Week of ${longDate(id)}`, `/week/${id}`, d.focus, Object.values(d.days || {}))
  }
  for (const [id, d] of study) {
    add('study', `${longDate(id)} (study)`, `/study/${id}`, d.priorities, d.notes, (d.tasks || []).flatMap((t) => [t.class, t.task]))
  }
  for (const [id, d] of lists) {
    const goal = id.startsWith('yearly')
    for (const [cat, items] of Object.entries(d.categories || {})) {
      for (const it of items || []) add(goal ? 'goal' : 'bucket', `${goal ? 'Yearly goal' : 'Bucket list'} · ${cat}`, goal ? '/goals' : '/bucket', it.text)
    }
  }
  for (const [id, d] of memories) add('memory', `Memory ${Number(id.slice(5))}`, '/memories', d.caption)
  for (const [id, d] of canvases) {
    const [type, period] = id.split('_')
    const m = monthOf(period)
    const where = { monthCal: ['month', `/month/${m}`], reflect: ['reflection', `/reflections/${m}`], dump: ['brain dump', `/dump/${m}`] }[type]
    if (where) add(where[0], `${cap(MONTHS[m - 1])} · ${where[0]}`, where[1], (d.boxes || []).map((b) => b.text), Object.values(d.cells || {}), (d.stickers || []).map((s) => s.label))
  }
  for (const [id, d] of relationship) {
    const m = monthOf(id)
    add('relationship', `${cap(MONTHS[m - 1])} · relationship`, `/relationship/${m}`, (d.log || []).map((r) => r.text),
      Object.values(d.days || {}).map((x) => x?.note))
  }
  out.sort((a, b) => (parseISO(b.to.split('/').pop()) ? 0 : 1) - (parseISO(a.to.split('/').pop()) ? 0 : 1))
  cache.set(uid, { at: startedAt, entries: out })
  return out
}
