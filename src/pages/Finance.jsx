import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Page, { DocStatus, busy } from '../components/Page'
import MonthPills from '../components/MonthPills'
import Art from '../components/Art'
import { ART } from '../lib/art'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'
import { uid4 } from '../lib/data'
import { monthKey } from '../lib/dates'
import { CATS, DEBT_KINDS, byCategory, debtTotals, money, totalsOf } from '../lib/finance'

const CAT_SELECT = { head: 'type', options: CATS.map(([id, label]) => [id, label]), fallback: 'other' }
const DEBT_SELECT = { head: 'who owes', field: 'kind', options: DEBT_KINDS, fallback: 'give' }

export default function Finance({ month }) {
  const doc = useAutosaveDoc(`finance/${monthKey(month)}`)
  const debtDoc = useAutosaveDoc('meta/debts') // debts are not tied to one month
  const data = doc.data
  const off = busy(doc)
  const totals = totalsOf(data) // the lists are the source of truth
  const spent = byCategory(data.expenses, data.bills)
  const budgets = data.budgets || {}
  const debts = debtTotals(debtDoc.data.items)
  const setList = (key) => (list) => doc.save({ [key]: list, totals: totalsOf({ ...data, [key]: list }) })
  const table = (key, title, head, color, rows, prefix, select) => (
    <Table key={`${month}-${key}`} title={title} head={head} color={color} minRows={rows} prefix={prefix} select={select}
      list={data[key]} total={money(totals[key])} onChange={setList(key)} disabled={off} />
  )
  return (
    <Page name="finance">
      <main className="page">
        <div className="head">
          <h1>monthly finance tracker</h1>
          <div className="headr"><Link className="pillink" to="/finance-year">year summary</Link><MonthPills base="finance" month={month} /></div>
        </div>
        <DocStatus docs={[doc, debtDoc]} />
        <div className="grid">
          <div className="col">
            <section className="flow">
              <div className="bar">money map</div>
              {[['total income', '+', totals.income], ['total bills', '-', totals.bills], ['total expenses', '-', totals.expenses], ['total', '=', totals.net]].map(([k, s, v]) => (
                <div key={k} className={'f' + (k === 'total' ? ' t' : '')}><span className="k">{k}</span><span className="s">{s}</span><span className={'v' + (k === 'total' && v < 0 ? ' neg' : '')}>{money(v)}</span></div>
              ))}
            </section>
            {table('income', 'money in', 'income source', 'teal', 6, 'i')}
          </div>
          <div className="col">
            <section className="goals">
              <h3><Art svg={ART.finance[0]} /> money wishes</h3>
              <textarea className="lines bare" value={data.goals || ''} disabled={off} aria-label="Money wishes"
                onChange={(e) => doc.save({ goals: e.target.value, totals })} />
            </section>
            {table('bills', 'must-pays', 'bill', 'orange', 6, 'b', CAT_SELECT)}
          </div>
          <div className="col">
            {table('expenses', 'money out', 'expense', 'pink', 7, 'e', CAT_SELECT)}
            <Table title="IOUs" head="person" color="purple" minRows={3} prefix="d" select={DEBT_SELECT}
              list={debtDoc.data.items} totalLabel="to give / to take" total={`${money(debts.give)} / ${money(debts.take)}`}
              onChange={(items) => debtDoc.save({ items })} disabled={busy(debtDoc)} />
          </div>
        </div>
        <Budgets spent={spent} budgets={budgets} disabled={off}
          onChange={(cat, v) => doc.save({ budgets: { [cat]: v }, totals })} />
      </main>
    </Page>
  )
}

/** One bar per category: what was spent (expenses + bills), and the budget limit line. Over budget turns red. */
function Budgets({ spent, budgets, onChange, disabled }) {
  const top = Math.max(1, ...CATS.map(([id]) => Math.max(spent[id], Number(budgets[id]) || 0)))
  return (
    <section className="budgets" aria-label="Spending by category">
      <div className="bar">spend limits <small>(expenses + bills · last box = limit for the month, empty = no limit)</small></div>
      <div className="bgrid">
        {CATS.map(([id, label, color]) => {
          const limit = Number(budgets[id]) || 0
          const over = limit > 0 && spent[id] > limit
          return (
            <div key={id} className={'bg' + (over ? ' over' : '')}>
              <span className="k"><i style={{ background: color }} />{label}</span>
              <span className="track" role="img" aria-label={`${label}: spent ${money(spent[id])}${limit ? ` of ${money(limit)}` : ''}`}>
                <i style={{ width: `${(spent[id] / top) * 100}%`, background: over ? '#d62d5b' : color }} />
                {limit > 0 && <b style={{ left: `${(limit / top) * 100}%` }} />}
              </span>
              <span className="v">{money(spent[id])}</span>
              <LimitInput value={limit} disabled={disabled} label={`${label} budget limit`} onChange={(v) => onChange(id, v)} />
            </div>
          )
        })}
      </div>
    </section>
  )
}

function LimitInput({ value, onChange, disabled, label }) {
  const [text, setText] = useState(null)
  return (
    <input className="bare num lim" inputMode="decimal" placeholder="limit" disabled={disabled} aria-label={label}
      value={text ?? (value ? String(value) : '')}
      onChange={(e) => {
        const t = e.target.value.replace(/,/g, '')
        if (!/^\d{0,12}(\.\d{0,2})?$/.test(t)) return
        setText(t)
        onChange(Number(t) || 0)
      }}
      onBlur={() => setText(null)} />
  )
}

/**
 * A table with a fixed size. When there are more rows than minRows it scrolls inside the table,
 * so the page never grows. select = { head, options: [[id, label]], fallback } adds a dropdown column.
 */
function Table({ title, head, color, list = [], total, totalLabel = 'total', onChange, minRows, prefix, select, disabled }) {
  const spare = useRef([])
  const used = new Set(list.map((r) => r.id))
  spare.current = spare.current.filter((id) => !used.has(id))
  const blanks = Math.max(1, minRows - list.length)
  while (spare.current.length < blanks) spare.current.push(uid4(prefix))
  const rows = [...list, ...spare.current.slice(0, blanks).map((id) => ({ id, label: '', amount: 0, blank: true }))]
  const field = select ? (select.field || 'cat') : null
  const valueOf = (r) => (select && select.options.some(([id]) => id === r[field]) ? r[field] : select?.fallback)

  const set = (row, change) => {
    const { blank, ...clean } = { ...row, ...change }
    if (blank && !clean.label && !clean.amount) return
    // a new row stores its type right away, so "I owe" and "owed to me" are never guessed later
    if (select && !clean[field]) clean[field] = select.fallback
    onChange(blank ? [...list, clean] : list.map((r) => (r.id === row.id ? clean : r)))
  }
  const tidy = (row) => !row.blank && !row.label && !row.amount && onChange(list.filter((r) => r.id !== row.id))

  return (
    <section className={`tbl ${color}${select ? ' withcat' : ''}`}>
      <div className="bar">{title}</div>
      <div className="body" style={{ '--rows': minRows }}>
        <div className="sub"><span>{head}</span><span>amount</span>{select && <span>{select.head}</span>}</div>
        {rows.map((r) => (
          <div key={r.id} className="r">
            <span><input className="bare" value={r.label} disabled={disabled} aria-label={`${title} name`}
              onChange={(e) => set(r, { label: e.target.value })} onBlur={() => tidy(r)} /></span>
            <span><Amount value={r.amount} disabled={disabled} label={`${title} amount`}
              onChange={(amount) => set(r, { amount })} onBlur={() => tidy(r)} /></span>
            {select && (
              <span>
                <select className="bare cat" value={valueOf(r)} disabled={disabled || r.blank} aria-label={`${title} ${select.head}`}
                  onChange={(e) => set(r, { [field]: e.target.value })}>
                  {select.options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="r tot"><span>{totalLabel}</span><span>{total}</span>{select && <span />}</div>
    </section>
  )
}

function Amount({ value, onChange, onBlur, disabled, label }) {
  const [text, setText] = useState(null) // keeps "12." while typing
  return (
    <input className="bare num" inputMode="decimal" disabled={disabled} aria-label={label}
      value={text ?? (value ? String(value) : '')}
      onChange={(e) => {
        const t = e.target.value.replace(/,/g, '')
        if (!/^\d{0,12}(\.\d{0,2})?$/.test(t)) return
        setText(t)
        onChange(Number(t) || 0)
      }}
      onBlur={() => { setText(null); onBlur() }} />
  )
}
