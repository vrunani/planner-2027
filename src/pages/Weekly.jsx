import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Page, { DocStatus, busy } from '../components/Page'
import MiniCalendar from '../components/MiniCalendar'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'
import { DAY_NAMES, YEAR, addDays, dow, iso, mondayOf, monthKey, parseISO } from '../lib/dates'

const COLORS = ['pink', 'teal', 'orange', 'yellow']

export default function Weekly() {
  const { mondayDate } = useParams()
  const [query] = useSearchParams()
  const monday = parseISO(mondayDate)
  if (!monday) return <Navigate to="/calendar" replace />
  if (dow(monday) !== 0) return <Navigate to={`/week/${iso(mondayOf(monday))}`} replace />
  const dates = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const inYear = dates.filter((d) => d.getFullYear() === YEAR)
  if (!inYear.length) return <Navigate to="/calendar" replace />

  // The month the user came from decides which days are active.
  const asked = Number((query.get('m') || '').split('-')[1])
  const month = inYear.some((d) => d.getMonth() + 1 === asked) ? asked : inYear[inYear.length - 1].getMonth() + 1
  return <WeekView monday={mondayDate} dates={dates} month={month} />
}

function WeekView({ monday, dates, month }) {
  const go = useNavigate()
  const doc = useAutosaveDoc(`weeks/${monday}`)
  const { focus = '', days = {} } = doc.data
  const off = busy(doc)
  const pick = (c) => {
    if (c.date.getFullYear() !== YEAR) return
    go(`/week/${iso(mondayOf(c.date))}?m=${monthKey(c.date.getMonth() + 1)}`)
  }
  return (
    <Page name="weekly">
      <main className="page">
        <DocStatus docs={doc} />
        <div className="grid">
          <div className="top">
            <MiniCalendar month={month} mark="wk" selected={dates.map(iso)} onPick={pick} />
            <label className="focus">
              <span>week mission</span>
              <textarea className="bare" value={focus} disabled={off} onChange={(e) => doc.save({ focus: e.target.value })} />
            </label>
          </div>
          {dates.map((d, i) => {
            const key = iso(d)
            const active = d.getFullYear() === YEAR && d.getMonth() + 1 === month
            const cls = active ? `c-${COLORS[(d.getDate() - 1) % 4]}${i > 4 ? ' we' : ''}` : 'off'
            return (
              <article key={key} className={`day ${cls}`}>
                <div className="dh"><b>{d.getDate()}</b><span>{DAY_NAMES[i]}</span></div>
                <textarea className="lines bare" value={days[key] || ''} readOnly={!active} disabled={active && off}
                  tabIndex={active ? 0 : -1} aria-label={`${DAY_NAMES[i]} ${key}`}
                  onChange={(e) => active && doc.save({ days: { [key]: e.target.value } })} />
              </article>
            )
          })}
        </div>
      </main>
    </Page>
  )
}
