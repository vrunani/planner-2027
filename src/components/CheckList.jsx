import { Timestamp } from 'firebase/firestore'
import { uid4 } from '../lib/data'
import { useRef } from 'react'
import { CheckIcon } from './Icons'
import { todayISO } from '../lib/dates'

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0)

/** Progress bar: done / total of the items that have text. */
export function Progress({ items = [], label }) {
  const list = items.filter((i) => i.text?.trim())
  const done = list.filter((i) => i.done).length
  const pct = list.length ? Math.round((done / list.length) * 100) : 0
  return (
    <div className="prog" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <i style={{ width: `${pct}%` }} /><span>{done}/{list.length} done</span>
    </div>
  )
}

/**
 * Undone items first, then blank rows, then done items at the bottom.
 * withDue: each item also gets an optional deadline (2027 only).
 */
export default function CheckList({ items = [], onChange, minRows = 4, label, disabled, withDue = false }) {
  const spare = useRef([])
  const used = new Set(items.map((i) => i.id))
  spare.current = spare.current.filter((id) => !used.has(id))
  const blanks = Math.max(1, minRows - items.length)
  while (spare.current.length < blanks) spare.current.push(uid4('g'))

  const open = items.filter((i) => !i.done).sort(byOrder)
  const done = items.filter((i) => i.done).sort(byOrder)
  const orders = items.map((i) => i.order ?? 0)
  const rows = [...open, ...spare.current.slice(0, blanks).map((id) => ({ id, text: '', blank: true })), ...done]
  const today = todayISO()

  const setText = (row, text) => {
    if (row.blank) {
      if (!text) return
      onChange([...items, { id: row.id, text, done: false, order: orders.length ? Math.max(...orders) + 1 : 0, doneAt: null }])
    } else onChange(items.map((i) => (i.id === row.id ? { ...i, text } : i)))
  }
  const setDue = (row, due) => onChange(items.map((i) => (i.id === row.id ? { ...i, due: due || '' } : i)))
  const toggle = (row) => {
    if (row.blank) return
    onChange(items.map((i) => {
      if (i.id !== row.id) return i
      return i.done
        ? { ...i, done: false, doneAt: null, order: Math.min(...orders) - 1 }
        : { ...i, done: true, doneAt: Timestamp.now() }
    }))
  }
  return (
    <ul>
      {rows.map((row) => {
        const late = withDue && row.due && !row.done && row.due < today
        return (
          <li key={row.id} className={(row.done ? 'done' : '') + (late ? ' late' : '')}>
            <button type="button" className={'box' + (row.done ? ' on' : '')} disabled={disabled || row.blank}
              aria-label={row.done ? 'Mark not done' : 'Mark done'} aria-pressed={!!row.done} onClick={() => toggle(row)}>
              {row.done && <CheckIcon />}
            </button>
            <input className="bare" value={row.text} disabled={disabled} aria-label={label}
              onChange={(e) => setText(row, e.target.value)}
              onBlur={() => !row.blank && !row.text.trim() && onChange(items.filter((i) => i.id !== row.id))} />
            {withDue && !row.blank && (
              <input type="date" className="due" value={row.due || ''} min="2027-01-01" max="2027-12-31" disabled={disabled}
                aria-label={`Deadline for ${row.text || 'this item'}`} title={late ? 'Past deadline' : 'Deadline'}
                onChange={(e) => setDue(row, e.target.value)} />
            )}
          </li>
        )
      })}
    </ul>
  )
}
