import { Link, Navigate, useParams } from 'react-router-dom'
import Page, { DocStatus, busy } from '../components/Page'
import Art from '../components/Art'
import { CheckIcon } from '../components/Icons'
import { ART } from '../lib/art'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'
import { useDayMark } from '../hooks/useMarks'
import { YEAR, addDays, dow, iso, pad, parseISO } from '../lib/dates'

const HOURS = Array.from({ length: 18 }, (_, i) => pad(i + 5))
const MINS = ['10', '20', '30', '40', '50', '60']

export default function Study() {
  const { date } = useParams()
  const parsed = parseISO(date)
  if (!parsed || parsed.getFullYear() !== YEAR) return <Navigate to="/study" replace />
  return <StudyView date={date} parsed={parsed} />
}

function StudyView({ date, parsed }) {
  const doc = useAutosaveDoc(`study/${date}`)
  const off = busy(doc)
  const { priorities = '', tasks = [], timetable = {}, notes = '' } = doc.data
  const has = Boolean(priorities.trim() || notes.trim() || tasks.length
    || Object.values(timetable).some((row) => Object.values(row || {}).some((v) => String(v).trim())))
  useDayMark('study', date, has, !doc.loading && !doc.error)
  const setTask = (id, change) => {
    const map = new Map(tasks.map((t) => [t.id, t]))
    map.set(id, { id, class: '', task: '', done: false, ...map.get(id), ...change })
    doc.save({ tasks: [...map.values()].filter((t) => t.class || t.task || t.done) })
  }
  const step = (n) => {
    const d = addDays(parsed, n)
    return d.getFullYear() === YEAR ? `/study/${iso(d)}` : `/study/${date}`
  }
  return (
    <Page name="study">
      <main className="page">
        <section className="side">
          <Link className="date" to="/study" title="Open study calendar"><b>date:</b><span>{date.split('-').reverse().join('/')}</span></Link>
          <div className="week">
            {'MTWTFSS'.split('').map((d, i) => (
              <Link key={i} to={step(i - dow(parsed))} className={i === dow(parsed) ? 'on' : ''}>{d}</Link>
            ))}
          </div>
          <DocStatus docs={doc} />
          <div className="card priorities">
            <h3><Art svg={ART.study[0]} /> top 3 today</h3>
            <textarea className="dots bare" value={priorities} disabled={off} aria-label="Priorities"
              onChange={(e) => doc.save({ priorities: e.target.value })} />
          </div>
          <div className="card notes">
            <h3><Art svg={ART.study[1]} /> notes</h3>
            <textarea className="lines bare" value={notes} disabled={off} aria-label="Notes"
              onChange={(e) => doc.save({ notes: e.target.value })} />
          </div>
        </section>
        <section className="tbl">
          <div className="th" title="to-study"><span><Art svg={ART.study[2]} /></span><span>class</span><span>task</span></div>
          {Array.from({ length: Math.max(17, tasks.length) }, (_, i) => {
            const id = `s${i + 1}`
            const t = tasks.find((x) => x.id === id) || { class: '', task: '', done: false }
            return (
              <div key={id} className={'tr' + (t.done ? ' done' : '')}>
                <span className="mid">
                  <button className={'box' + (t.done ? ' on' : '')} disabled={off} aria-pressed={t.done}
                    aria-label={`Task ${i + 1} done`} onClick={() => setTask(id, { done: !t.done })}>{t.done && <CheckIcon />}</button>
                </span>
                <span><input className="bare" value={t.class} disabled={off} aria-label={`Class ${i + 1}`} onChange={(e) => setTask(id, { class: e.target.value })} /></span>
                <span><input className="bare" value={t.task} disabled={off} aria-label={`Task ${i + 1}`} onChange={(e) => setTask(id, { task: e.target.value })} /></span>
              </div>
            )
          })}
        </section>
        <section className="tt">
          <div className="tt-title"><Art svg={ART.study[3]} /> time grid</div>
          <div className="tt-h"><span className="t" />{MINS.map((m) => <span key={m}>{m}</span>)}</div>
          {HOURS.map((h) => (
            <div key={h} className="hr">
              <span className="h">{Number(h)}:00</span>
              {MINS.map((m) => (
                <span key={m}>
                  <input className="bare" value={timetable[h]?.[m] || ''} disabled={off} title={timetable[h]?.[m] || ''}
                    aria-label={`${Number(h)}:00, ${m} minutes`}
                    onChange={(e) => doc.save({ timetable: { [h]: { [m]: e.target.value } } })} />
                </span>
              ))}
            </div>
          ))}
        </section>
      </main>
    </Page>
  )
}
