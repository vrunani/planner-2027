import Page, { DocStatus, busy } from '../components/Page'
import MonthPills from '../components/MonthPills'
import { PlusIcon } from '../components/Icons'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'
import { monthKey } from '../lib/dates'

const MAX_ROWS = 16

/**
 * Click a cell, type in that cell. Like the finance tracker.
 * Saved as cells: { a1: 'text', b3: 'text' } (column letter + row number), so two edits never overwrite each other.
 */
function CellPage({ month, type, base, title, columns, startRows, hint }) {
  const period = monthKey(month)
  const doc = useAutosaveDoc(`canvases/${type}_${period}`)
  const off = busy(doc)
  const cells = doc.data.cells || {}
  const rows = Math.min(MAX_ROWS, Math.max(startRows, doc.data.rows || 0))
  const old = (doc.data.boxes || []).filter((b) => b.text?.trim())

  const setCell = (key, text) => doc.save({ type, period, cells: { [key]: text } })

  return (
    <Page name={type}>
      <main className="page">
        <div className="head">
          <h1>{title}</h1>
          <div className="headr">
            <button type="button" className="pillink" disabled={off || rows >= MAX_ROWS} onClick={() => doc.save({ type, period, rows: rows + 1 })}>
              + line
            </button>
            <MonthPills base={base} month={month} />
          </div>
        </div>
        <DocStatus docs={doc} />
        <p className="cellhint">{hint}</p>
        <div className="cellgrid" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
          {columns.map(([col, name, color]) => (
            <section key={col} className={`tbl ${color}`}>
              <div className="bar">{name}</div>
              {Array.from({ length: rows }, (_, r) => {
                const key = `${col}${r + 1}`
                return (
                  <label key={key} className="cellrow">
                    <span className="no">{r + 1}</span>
                    <textarea className="bare" maxLength={200} value={cells[key] || ''} disabled={off}
                      aria-label={`${name}, row ${r + 1}`} onChange={(e) => setCell(key, e.target.value)} />
                  </label>
                )
              })}
            </section>
          ))}
        </div>
        {old.length > 0 && (
          <details className="oldnotes">
            <summary>{old.length} note{old.length === 1 ? '' : 's'} from the old free-text layout</summary>
            <ul>{old.map((b) => <li key={b.id}>{b.text}</li>)}</ul>
            <p className="status">Copy anything you want into the cells above. Then you can leave these here, they do no harm.</p>
          </details>
        )}
      </main>
    </Page>
  )
}

export function Reflections({ month }) {
  return (
    <CellPage month={month} type="reflect" base="reflections" title="monthly reflections" startRows={6}
      hint="Click any cell and type. Each cell is its own note."
      columns={[['a', 'how it went', 'pink'], ['b', 'thank you for', 'yellow'], ['c', 'lessons', 'teal']]} />
  )
}

export function BrainDump({ month }) {
  return (
    <CellPage month={month} type="dump" base="dump" title="monthly brain dump" startRows={8}
      hint="Click any cell and type. One thought per cell."
      columns={[['a', 'on my mind', 'pink'], ['b', 'sparks', 'yellow'], ['c', 'don\'t forget', 'teal'], ['d', 'let it go', 'orange']]} />
  )
}
