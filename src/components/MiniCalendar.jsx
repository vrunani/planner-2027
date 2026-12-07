import { MONTHS, monthWeeks, todayISO } from '../lib/dates'

/** selected days get the `mark` class. `now` rings today. `has` puts a dot on days with content (marks[iso]). */
export default function MiniCalendar({ month, selected = [], mark = 'today', marks = {}, onPick }) {
  const name = MONTHS[month - 1]
  const today = todayISO()
  return (
    <div className="mini">
      <h2>{name[0].toUpperCase() + name.slice(1)}</h2>
      <div className="mg">
        {'MTWTFSS'.split('').map((d, i) => <span key={i} className="dw">{d}</span>)}
        {monthWeeks(month).flat().map((c) => (
          <span key={c.iso} role="button" tabIndex={0} aria-label={c.iso}
            className={['pick', c.inMonth ? '' : 'off', selected.includes(c.iso) ? mark : '', c.iso === today ? 'now' : '', marks[c.iso] ? 'has' : ''].join(' ')}
            onClick={() => onPick(c)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(c))}>{c.day}</span>
        ))}
      </div>
    </div>
  )
}
