import { useEffect, useState } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { doc as fsDoc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../hooks/useAuth'
import Page, { DocStatus, busy } from '../components/Page'
import MiniCalendar from '../components/MiniCalendar'
import Art from '../components/Art'
import { CheckIcon, ChevronIcon, PlusIcon } from '../components/Icons'
import { ART } from '../lib/art'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'
import { useDayMark } from '../hooks/useMarks'
import { YEAR, addDays, iso, longDate, pad, parseISO, todayISO } from '../lib/dates'

const HOURS = Array.from({ length: 18 }, (_, i) => pad(i + 5))
const MIN_ROWS = 8
const hasContent = (d) => Boolean(
  (d.priorities || '').trim() || (d.notes || '').trim() || (d.todos || []).length
  || Object.values(d.schedule || {}).some((v) => String(v).trim()))

/** Looks back up to 3 days for to-dos that were not finished. */
async function findUnfinished(uid, date) {
  const base = parseISO(date)
  for (let i = 1; i <= 3; i++) {
    const d = addDays(base, -i)
    if (d.getFullYear() !== YEAR) break
    const snap = await getDoc(fsDoc(db, 'users', uid, 'days', iso(d)))
    const items = (snap.data()?.todos || []).filter((t) => t.text && !t.done)
    if (items.length) return { from: iso(d), items }
  }
  return null
}

export default function Daily() {
  const { date } = useParams()
  const parsed = parseISO(date)
  if (!parsed || parsed.getFullYear() !== YEAR) return <Navigate to="/calendar" replace />
  return <DayView key={date} date={date} month={parsed.getMonth() + 1} parsed={parsed} />
}

function DayView({ date, month, parsed }) {
  const go = useNavigate()
  const { user } = useAuth()
  const doc = useAutosaveDoc(`days/${date}`)
  const off = busy(doc)
  const { priorities = '', todos = [], schedule = {}, notes = '', todoRows = 0 } = doc.data
  const marks = useDayMark('days', date, hasContent(doc.data), !doc.loading && !doc.error)
  const maxId = Math.max(0, ...todos.map((t) => Number(String(t.id).slice(1)) || 0))
  const rows = Math.max(MIN_ROWS, todoRows, maxId)
  const [offer, setOffer] = useState(null)
  const [msg, setMsg] = useState('')

  const setTodo = (id, change) => {
    const map = new Map(todos.map((t) => [t.id, t]))
    map.set(id, { id, text: '', done: false, ...map.get(id), ...change })
    doc.save({ todos: [...map.values()].filter((t) => t.text || t.done) })
  }

  // Offer yesterday's unfinished to-dos on today's page (and past pages). Future pages are left alone.
  useEffect(() => {
    if (doc.loading || doc.error || doc.data.carriedFrom || date > todayISO()) { setOffer(null); return }
    let alive = true
    findUnfinished(user.uid, date).then((r) => alive && setOffer(r)).catch(() => {})
    return () => { alive = false }
  }, [date, doc.loading, doc.error, doc.data.carriedFrom, user.uid])

  const carry = (found) => {
    const have = new Set(todos.map((t) => t.text.trim().toLowerCase()))
    const used = new Set(todos.map((t) => t.id))
    let n = 0
    const added = found.items
      .filter((t) => !have.has(t.text.trim().toLowerCase()))
      .map((t) => {
        do { n += 1 } while (used.has(`t${n}`))
        used.add(`t${n}`)
        return { id: `t${n}`, text: t.text, done: false }
      })
    const all = [...todos, ...added]
    const top = Math.max(0, ...all.map((t) => Number(t.id.slice(1)) || 0))
    doc.save({ todos: all, carriedFrom: found.from, todoRows: Math.max(rows, top) })
    setOffer(null)
    setMsg(added.length ? `Added ${added.length} from ${longDate(found.from)}.` : 'Those are already on this page.')
  }
  const carryNow = async () => {
    setMsg('')
    try {
      const found = await findUnfinished(user.uid, date)
      if (found) carry(found)
      else setMsg('Nothing unfinished in the last 3 days.')
    } catch { setMsg('Could not check earlier days. Try again online.') }
  }

  const step = (n) => {
    const d = addDays(parsed, n)
    return d.getFullYear() === YEAR ? iso(d) : null
  }
  const prev = step(-1), next = step(1)

  return (
    <Page name="daily">
      <main className="page">
        <section className="side">
          <MiniCalendar month={month} selected={[date]} marks={marks}
            onPick={(c) => c.date.getFullYear() === YEAR && go(`/day/${c.iso}`)} />
          <div className="daynav">
            <button aria-label="Previous day" disabled={!prev} onClick={() => go(`/day/${prev}`)}><ChevronIcon dir="left" /></button>
            <div className="datetag">{date.split('-').reverse().join('/')}</div>
            <button aria-label="Next day" disabled={!next} onClick={() => go(`/day/${next}`)}><ChevronIcon /></button>
          </div>
          <DocStatus docs={doc} />
          <div className="card prio">
            <h3><Art svg={ART.daily[0]} /> top 3 today</h3>
            <textarea className="dots bare" value={priorities} disabled={off} aria-label="Priorities"
              onChange={(e) => doc.save({ priorities: e.target.value })} />
          </div>
          <div className="card todos">
            <h3><Art svg={ART.daily[1]} /> to-do list</h3>
            {offer && (
              <div className="carry" role="status">
                <span>{offer.items.length} unfinished from {longDate(offer.from)}</span>
                <button type="button" onClick={() => carry(offer)}>bring forward</button>
                <button type="button" className="x" aria-label="Dismiss" onClick={() => doc.save({ carriedFrom: offer.from })}>×</button>
              </div>
            )}
            {Array.from({ length: rows }, (_, i) => {
              const id = `t${i + 1}`
              const todo = todos.find((t) => t.id === id) || { text: '', done: false }
              return (
                <div key={id} className={'todo' + (todo.done ? ' done' : '')}>
                  <button className={'box' + (todo.done ? ' on' : '')} disabled={off} aria-pressed={todo.done}
                    aria-label={`To-do ${i + 1} done`} onClick={() => setTodo(id, { done: !todo.done })}>
                    {todo.done && <CheckIcon />}
                  </button>
                  <input className="bare" value={todo.text} disabled={off} aria-label={`To-do ${i + 1}`}
                    onChange={(e) => setTodo(id, { text: e.target.value })} />
                </div>
              )
            })}
            <div className="todo-tools">
              <button type="button" disabled={off} onClick={() => doc.save({ todoRows: rows + 1 })}>+ line</button>
              <button type="button" disabled={off} onClick={carryNow}>↻ bring forward</button>
            </div>
            {msg && <p className="status" role="status">{msg}</p>}
          </div>
        </section>
        <section className="card notes">
          <h3><Art svg={ART.daily[3]} /> scribbles</h3>
          <textarea className="lines bare" value={notes} disabled={off} aria-label="Notes"
            onChange={(e) => doc.save({ notes: e.target.value })} />
        </section>
        <section className="tt">
          <div className="tt-h"><Art svg={ART.daily[2]} /> my day plan</div>
          {HOURS.map((h) => (
            <label key={h} className="hr">
              <span>{Number(h)}:00</span>
              <input className="slot bare" value={schedule[h] || ''} disabled={off}
                onChange={(e) => doc.save({ schedule: { [h]: e.target.value } })} />
            </label>
          ))}
        </section>
      </main>
    </Page>
  )
}
