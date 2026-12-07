import { Link } from 'react-router-dom'
import { SHORT } from '../lib/dates'

export default function MonthPills({ base, month }) {
  return (
    <div className="msel">
      {SHORT.map((s, i) => (
        <Link key={s} to={`/${base}/${i + 1}`} className={'m' + (month === i + 1 ? ' on' : '')}>{s}</Link>
      ))}
    </div>
  )
}
