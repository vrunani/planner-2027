import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Page, { DocStatus, busy } from '../components/Page'
import MonthPills from '../components/MonthPills'
import Art from '../components/Art'
import { ART } from '../lib/art'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'
import { DEL } from '../lib/data'
import { daysIn, dow, monthKey, pad, YEAR } from '../lib/dates'

import { MOODS, moodLabel } from '../lib/moods'
const COLOR = Object.fromEntries(MOODS)

export default function Mood({ month }) {
  const go = useNavigate()
  const doc = useAutosaveDoc(`moods/${monthKey(month)}`)
  const days = doc.data.days || {}
  const [picking, setPicking] = useState(null)
  const blanks = dow(new Date(YEAR, month - 1, 1))
  const choose = (mood) => {
    doc.save({ days: { [picking]: mood || DEL } })
    setPicking(null)
  }

  return (
    <Page name="mood">
      <main className="page">
        <div className="head"><h1>monthly mood tracker</h1><MonthPills base="mood" month={month} /></div>
        <DocStatus docs={doc} />
        <div className="layout">
          <aside className="legend">
            <h2>mood key</h2>
            {MOODS.map(([name], i) => <div key={name} className="lg"><Art svg={ART.mood[i]} /><span>{moodLabel(name)}</span></div>)}
          </aside>
          <section className="board">
            <div className="dow">{'MTWTFSS'.split('').map((d, i) => <span key={i}>{d}</span>)}</div>
            <div className="dg">
              {Array.from({ length: blanks }, (_, i) => <div key={`b${i}`} className="dc blank"><i /></div>)}
              {Array.from({ length: daysIn(month) }, (_, i) => {
                const dd = pad(i + 1)
                return (
                  <div key={dd} className="dc">
                    <button disabled={busy(doc)} style={{ background: COLOR[days[dd]] || 'var(--paper)' }}
                      aria-label={`Day ${i + 1}: ${moodLabel(days[dd]) || 'no mood'}`} title={moodLabel(days[dd]) || ''} onClick={() => setPicking(dd)} />
                    <b>{i + 1}</b>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

      </main>
      {picking && (
        <div className="overlay" onClick={() => setPicking(null)}>
          <div className="modal" role="dialog" aria-label="Pick a mood" onClick={(e) => e.stopPropagation()}>
            <h2>how was day {Number(picking)}?</h2>
            <div className="moodpick">
              {MOODS.map(([name, color], i) => (
                <button key={name} style={{ borderColor: color }} onClick={() => choose(name)}><Art svg={ART.mood[i]} />{moodLabel(name)}</button>
              ))}
            </div>
            <button onClick={() => go(`/day/${YEAR}-${pad(month)}-${picking}`)}>open this day's page</button>
            <button onClick={() => choose(null)}>clear</button>
            <button onClick={() => setPicking(null)}>cancel</button>
          </div>
        </div>
      )}
    </Page>
  )
}
