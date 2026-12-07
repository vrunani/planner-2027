import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../hooks/useAuth'
import Page from '../components/Page'
import { MONTHS, SHORT, YEAR, monthKey } from '../lib/dates'
import { CATS, byCategory, money, totalsOf } from '../lib/finance'
import { friendly } from '../lib/errors'

export default function FinanceYear() {
  const { user } = useAuth()
  const [docs, setDocs] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    getDocs(collection(db, 'users', user.uid, 'finance'))
      .then((snap) => alive && setDocs(Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]))))
      .catch((e) => alive && setError(friendly(e, 'Could not load. Connect to the internet and try again.')))
    return () => { alive = false }
  }, [user.uid])

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = docs?.[monthKey(i + 1)] || {}
    return { m: i + 1, ...totalsOf(d), cats: byCategory(d.expenses, d.bills) }
  })
  const year = months.reduce((t, r) => ({ income: t.income + r.income, bills: t.bills + r.bills, expenses: t.expenses + r.expenses }), { income: 0, bills: 0, expenses: 0 })
  const net = year.income - year.bills - year.expenses
  const rate = year.income ? Math.round((net / year.income) * 100) : 0
  const catTotals = CATS.map(([id, label, color]) => ({ id, label, color, v: months.reduce((t, r) => t + r.cats[id], 0) })).sort((a, b) => b.v - a.v)
  const top = Math.max(1, ...months.map((r) => Math.max(r.income, r.bills + r.expenses)))
  const catTop = Math.max(1, ...catTotals.map((c) => c.v))

  return (
    <Page name="finance">
      <main className="page report">
        <div className="head"><h1>{YEAR} coin count</h1><Link className="pillink" to="/finance/1">back to months</Link></div>
        {error && <div className="status err" role="alert">{error}</div>}
        {!docs && !error && <div className="status" role="status">loading...</div>}
        {docs && (
          <>
            <div className="ysum">
              {[['income', 'money in', year.income], ['bills', 'must-pays', year.bills], ['expenses', 'money out', year.expenses], ['saved', 'saved', net]].map(([k, label, v]) => (
                <div key={k} className={'tile' + (k === 'saved' && v < 0 ? ' neg' : '')}><small>{label}</small><b>{money(v)}</b></div>
              ))}
              <div className="tile"><small>savings rate</small><b>{rate}%</b></div>
            </div>
            <h2 className="sec">income vs spending, by month</h2>
            <div className="ybars" role="img" aria-label="Income and spending for each month">
              {months.map((r) => (
                <div key={r.m} className="yb">
                  <div className="cols">
                    <i className="inc" style={{ height: `${(r.income / top) * 100}%` }} title={`${MONTHS[r.m - 1]} income ${money(r.income)}`} />
                    <i className="out" style={{ height: `${((r.bills + r.expenses) / top) * 100}%` }} title={`${MONTHS[r.m - 1]} spending ${money(r.bills + r.expenses)}`} />
                  </div>
                  <span>{SHORT[r.m - 1]}</span>
                </div>
              ))}
            </div>
            <p className="legend-dot"><i className="sw inc" /> income <i className="sw out" /> bills + expenses</p>
            <h2 className="sec">where the money went (expenses + bills)</h2>
            <div className="cbars">
              {catTotals.map((c) => (
                <div key={c.id} className="bg">
                  <span className="k"><i style={{ background: c.color }} />{c.label}</span>
                  <span className="track"><i style={{ width: `${(c.v / catTop) * 100}%`, background: c.color }} /></span>
                  <span className="v">{money(c.v)}</span>
                </div>
              ))}
            </div>
            <h2 className="sec">month by month</h2>
            <div className="scroll">
              <table className="ytable">
                <thead><tr><th>month</th><th>income</th><th>bills</th><th>expenses</th><th>left</th></tr></thead>
                <tbody>
                  {months.map((r) => (
                    <tr key={r.m}><td><Link to={`/finance/${r.m}`}>{MONTHS[r.m - 1]}</Link></td><td>{money(r.income)}</td><td>{money(r.bills)}</td><td>{money(r.expenses)}</td><td className={r.net < 0 ? 'neg' : ''}>{money(r.net)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </Page>
  )
}
