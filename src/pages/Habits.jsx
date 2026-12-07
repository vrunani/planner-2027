import { useState } from 'react'
import { arrayRemove, arrayUnion } from 'firebase/firestore'
import Page, { DocStatus, busy } from '../components/Page'
import MonthPills from '../components/MonthPills'
import { CloseIcon, PlusIcon } from '../components/Icons'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'
import { DEL, deepMerge, uid4 } from '../lib/data'
import { daysIn, monthKey } from '../lib/dates'
import { habitStats } from '../lib/habitStats'
import { NEVER, habitsForMonth, seedFromMonths } from '../lib/habitDefs'

const SWATCHES = ['#FF4F8B', '#FFB81F', '#18B3A6', '#FF7A45', '#9B7BE0', '#6FB1FF']
const inkFor = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? '#1d1d1d' : '#fff'
}

export default function Habits({ month }) {
  const defs = useAutosaveDoc('meta/habits', { seed: seedFromMonths }) // the habit list for the whole year
  const doc = useAutosaveDoc(`habits/${monthKey(month)}`) // this month's ticks
  const list = defs.data.list || {}
  const habits = habitsForMonth(list, month)
  const checks = doc.data.checks || {}
  const [name, setName] = useState('')
  const [color, setColor] = useState(SWATCHES[0])
  const off = busy(doc) || busy(defs)
  const count = daysIn(month)
  const days = Array.from({ length: count }, (_, i) => i + 1)
  const cols = { gridTemplateColumns: `170px repeat(${count}, minmax(0, 1fr)) 52px 60px` }

  const add = (e) => {
    e.preventDefault()
    if (!name.trim() || off) return
    const order = Math.max(-1, ...Object.values(list).map((h) => h.order ?? 0)) + 1
    defs.save({ list: { [uid4('h')]: { name: name.trim(), color, order, from: month, until: NEVER } } })
    setName('')
    setColor(SWATCHES[(habits.length + 1) % SWATCHES.length])
  }
  const toggle = (id, day) => {
    const ticks = checks[id] || []
    const on = ticks.includes(day)
    const next = on ? ticks.filter((d) => d !== day) : [...ticks, day]
    doc.save({ checks: { [id]: on ? arrayRemove(day) : arrayUnion(day) } },
      { now: true, apply: (data) => deepMerge(data, { checks: { [id]: next } }) })
  }
  // Remove from this month onwards. Earlier months keep it.
  const remove = (h) => {
    const later = month === h.from ? 'It will be deleted.' : `It stays in earlier months and is removed from ${monthKey(month)} onwards.`
    if (!window.confirm(`Remove "${h.name}"? ${later}`)) return
    defs.save({ list: { [h.id]: month === h.from ? DEL : { until: month } } })
    doc.save({ checks: { [h.id]: DEL } })
  }

  return (
    <Page name="habits">
      <main className="page">
        <div className="head"><h1>monthly habit tracker</h1><MonthPills base="habits" month={month} /></div>
        <form className="addhabit" onSubmit={add}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="new habit" maxLength={40} aria-label="Habit name" />
          {SWATCHES.map((s) => (
            <button type="button" key={s} className={'sw' + (s === color ? ' on' : '')} style={{ background: s }} aria-label={`Colour ${s}`} onClick={() => setColor(s)} />
          ))}
          <input type="color" value={color} onChange={(e) => setColor(e.target.value.toUpperCase())} aria-label="Custom colour" />
          <button className="addbtn" disabled={off}><PlusIcon /> add habit</button>
        </form>
        <DocStatus docs={[defs, doc]} />
        <div className="scroll">
          <div className="tracker">
            <div className="hd" style={cols}>
              <span className="lab">habit</span>
              {days.map((d) => <span key={d}>{d}</span>)}
              <span className="endh" title="Days ticked this month">ticked</span>
              <span className="endh" title="Best run: most days in a row ticked this month">best run</span>
            </div>
            {habits.map((h) => {
              const s = habitStats(checks[h.id], month)
              return (
                <div key={h.id} className="row" style={cols}>
                  <span className="name filled" style={{ background: h.color, color: inkFor(h.color) }}>
                    <em title={h.name}>{h.name}</em>
                    <button aria-label={`Remove ${h.name}`} disabled={off} onClick={() => remove(h)}><CloseIcon /></button>
                  </span>
                  {days.map((d) => {
                    const on = (checks[h.id] || []).includes(d)
                    return <button key={d} className="c" disabled={off} style={on ? { background: h.color } : undefined}
                      aria-pressed={on} aria-label={`${h.name}, day ${d}`} onClick={() => toggle(h.id, d)} />
                  })}
                  <span className="endv" title="Days ticked">{s.done}</span>
                  <span className="endv" title="Longest streak (days in a row)">{s.best}</span>
                </div>
              )
            })}
            {Array.from({ length: Math.max(0, 10 - habits.length) }, (_, i) => (
              <div key={i} className={`row t-${['pink', 'yellow', 'teal', 'orange'][(habits.length + i) % 4]}`} style={cols}>
                <span className="name" />{days.map((d) => <span key={d} className="c" />)}<span className="endv" /><span className="endv" />
              </div>
            ))}
          </div>
        </div>
        <p className="status">Habits carry forward to every month. Remove one and it is gone from that month onwards. <b>ticked</b> = days ticked, <b>best run</b> = most days in a row.</p>
      </main>
    </Page>
  )
}
