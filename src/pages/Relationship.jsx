import { useRef, useState } from 'react'
import Page, { DocStatus, busy } from '../components/Page'
import MonthPills from '../components/MonthPills'
import { NoteIcon } from '../components/Icons'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'
import { uid4 } from '../lib/data'
import { daysIn, dow, iso, monthKey, pad, parseISO, YEAR } from '../lib/dates'

const MARKS = [
  ['we_met', 'first hello', '#18B3A6'],
  ['cute_happy_day', 'sweet day', '#FF4F8B'],
  ['fight', 'storm', '#FF7A45'],
  ['long_call_chat', 'long talk', '#FFB81F'],
  ['surprise_gift', 'surprise!', '#9B7BE0'],
  ['important_day', 'big day', '#6FB1FF'],
]

const shortDate = (s) => parseISO(s)?.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) || ''

export default function Relationship({ month }) {
  const period = monthKey(month)
  const doc = useAutosaveDoc(`relationship/${period}`)
  const days = doc.data.days || {}
  // Old rows that a circle added by itself (a type, but no text) are dropped.
  const log = (doc.data.log || []).filter((r) => r.text || !r.type)
  const off = busy(doc)
  const [noteDay, setNoteDay] = useState(null)
  const spare = useRef([])
  const blanks = Math.max(1, 11 - log.length)
  spare.current = spare.current.filter((id) => !log.some((r) => r.id === id))
  while (spare.current.length < blanks) spare.current.push(uid4('r'))
  const rows = [...log, ...spare.current.slice(0, blanks).map((id) => ({ id, date: '', text: '', blank: true }))]

  // Circles only colour the calendar. They never add to the list.
  const toggle = (dd, mark) => {
    const day = { marks: [], note: '', ...days[dd] }
    const marks = day.marks.includes(mark) ? day.marks.filter((m) => m !== mark) : [...day.marks, mark]
    doc.save({ days: { [dd]: { marks, note: day.note } } })
  }
  const saveLog = (list) => doc.save({ log: list.map(({ id, date, text }) => ({ id, date, text })) })
  const setText = (row, text) => {
    if (!row.blank) return saveLog(log.map((r) => (r.id === row.id ? { ...r, text } : r)))
    if (text) saveLog([...log, { id: row.id, date: iso(new Date()), text }])
  }
  const tidy = (row) => !row.blank && !row.text.trim() && saveLog(log.filter((r) => r.id !== row.id))
  const setNote = (dd, note) => doc.save({ days: { [dd]: { marks: days[dd]?.marks || [], note } } })

  return (
    <Page name="relationship">
      <main className="page">
        <div className="head"><h1>monthly relationship tracker</h1><MonthPills base="relationship" month={month} /></div>
        <div className="key">
          <h2>moment key</h2>
          {MARKS.map(([id, name, color]) => <div key={id} className="lg"><i style={{ background: color }} /><span>{name}</span></div>)}
        </div>
        <DocStatus docs={doc} />
        <div className="layout">
          <section className="calbox">
            <div className="dow">{['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d) => <span key={d}>{d}</span>)}</div>
            <div className="dg">
              {Array.from({ length: dow(new Date(YEAR, month - 1, 1)) }, (_, i) => <div key={`b${i}`} className="blank" />)}
              {Array.from({ length: daysIn(month) }, (_, i) => {
                const dd = pad(i + 1)
                const day = days[dd] || {}
                return (
                  <div key={dd} className="dc">
                    <div className="top">
                      <b>{i + 1}</b>
                      <button className={'notebtn' + (day.note ? ' has' : '')} disabled={off} title={day.note || 'Add note'}
                        aria-label={`Note for day ${i + 1}`} onClick={() => setNoteDay(dd)}><NoteIcon /></button>
                    </div>
                    <div className="dots">
                      {MARKS.map(([id, name, color]) => {
                        const on = day.marks?.includes(id)
                        return <button key={id} disabled={off} style={{ borderColor: color, background: on ? color : 'var(--paper)' }}
                          title={name} aria-label={`${name}, day ${i + 1}`} aria-pressed={!!on} onClick={() => toggle(dd, id)} />
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
          <section className="logbox">
            <div className="lt">important moments</div>
            <div className="lh"><span>date</span><span>what happened</span></div>
            {rows.map((r) => (
              <div key={r.id} className="lr">
                <span className="when">{shortDate(r.date)}</span>
                <span><input className="bare" value={r.text} disabled={off} aria-label="What happened"
                  onChange={(e) => setText(r, e.target.value)} onBlur={() => tidy(r)} /></span>
              </div>
            ))}
          </section>
        </div>
      </main>
      {noteDay && (
        <div className="overlay" onClick={() => setNoteDay(null)}>
          <form className="modal" role="dialog" aria-label="Day note" onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); setNoteDay(null) }}>
            <h2>note for day {Number(noteDay)}</h2>
            <input autoFocus value={days[noteDay]?.note || ''} maxLength={80} aria-label="Short note" onChange={(e) => setNote(noteDay, e.target.value)} />
            <button>done</button>
          </form>
        </div>
      )}
    </Page>
  )
}
