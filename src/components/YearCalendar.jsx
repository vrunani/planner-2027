import { Link } from 'react-router-dom'
import { MONTHS, YEAR, monthWeeks, todayISO } from '../lib/dates'

const COLORS = ['pink', 'teal', 'orange', 'yellow']

/** marks: { 'YYYY-MM-DD': 1 } puts a dot under days that have content. */
export default function YearCalendar({ title, dayPath, monthLinks = true, marks = {} }) {
  const today = todayISO()
  return (
    <main className="page">
      <h1 className="year">{title || YEAR}</h1>
      <div className="grid">
        {MONTHS.map((name, i) => (
          <article key={name} className={`month c-${COLORS[i % 4]}`}>
            <h2>{monthLinks ? <Link to={`/month/${i + 1}`}>{name}</Link> : name}</h2>
            <div className="dow">{'MTWTFSS'.split('').map((d, k) => <span key={k}>{d}</span>)}</div>
            <div className="days">
              {monthWeeks(i + 1).flat().map((c, k) => {
                const cls = [k % 7 > 4 ? 'we' : '', c.inMonth ? '' : 'off', c.inMonth && c.iso === today ? 'now' : '', c.inMonth && marks[c.iso] ? 'has' : ''].join(' ')
                return c.inMonth
                  ? <span key={c.iso} className={cls}><Link to={`${dayPath}/${c.iso}`}>{c.day}</Link></span>
                  : <span key={c.iso} className={cls}>{c.day}</span>
              })}
            </div>
          </article>
        ))}
      </div>
      <p className="legend-dot"><i className="has-dot" /> has notes or to-dos · <i className="now-dot" /> today</p>
    </main>
  )
}
