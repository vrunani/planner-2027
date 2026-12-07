import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../hooks/useAuth'
import Page from '../components/Page'
import { SHORT, YEAR, daysIn, monthKey } from '../lib/dates'
import { money, totalsOf } from '../lib/finance'
import { friendly } from '../lib/errors'
import { habitStats } from '../lib/habitStats'
import { habitsForMonth } from '../lib/habitDefs'

import { MOODS, moodLabel } from '../lib/moods'

const load = async (uid, name) => Object.fromEntries((await getDocs(collection(db, 'users', uid, name))).docs.map((d) => [d.id, d.data()]))
const countDone = (doc) => {
  const items = Object.values(doc?.categories || {}).flat().filter((i) => i.text)
  return { done: items.filter((i) => i.done).length, total: items.length }
}

export default function Review() {
  const { user } = useAuth()
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    Promise.all(['habits', 'moods', 'finance', 'lists', 'memories', 'meta', 'relationship'].map((n) => load(user.uid, n)))
      .then(([habits, moods, finance, lists, memories, meta, relationship]) => alive && setD({ habits, moods, finance, lists, memories, meta, relationship }))
      .catch((e) => alive && setError(friendly(e, 'Could not load. Connect to the internet and try again.')))
    return () => { alive = false }
  }, [user.uid])

  const now = new Date()
  const preview = now.getFullYear() === YEAR && now.getMonth() < 11
  const before = now.getFullYear() < YEAR

  let body = null
  if (d) {
    const defs = d.meta.habits?.list
    // new accounts use the year-wide list; older data falls back to each month's own list
    const listFor = (m) => (defs ? habitsForMonth(defs, m) : d.habits[monthKey(m)]?.habits || [])
    const habitPct = Array.from({ length: 12 }, (_, i) => {
      const doc = d.habits[monthKey(i + 1)]
      const list = listFor(i + 1)
      if (!list.length) return null
      const stats = list.map((h) => habitStats(doc.checks?.[h.id], i + 1))
      const total = daysIn(i + 1)
      // For a finished month use the whole month. habitStats uses days so far.
      return Math.round(stats.reduce((t, s) => t + (s.elapsed ? s.pct : (s.done / total) * 100), 0) / stats.length)
    })
    const bestStreak = Math.max(0, ...Object.entries(d.habits).flatMap(([id, doc]) => listFor(Number(id.split('-')[1])).map((h) => habitStats(doc.checks?.[h.id], Number(id.split('-')[1])).best)))
    const moodCount = Object.fromEntries(MOODS.map(([n]) => [n, 0]))
    for (const doc of Object.values(d.moods)) for (const m of Object.values(doc.days || {})) if (m in moodCount) moodCount[m] += 1
    const moodTotal = Object.values(moodCount).reduce((a, b) => a + b, 0)
    const money12 = Array.from({ length: 12 }, (_, i) => totalsOf(d.finance[monthKey(i + 1)]))
    const income = money12.reduce((t, r) => t + r.income, 0)
    const out = money12.reduce((t, r) => t + r.bills + r.expenses, 0)
    const goals = countDone(d.lists.yearly_2027)
    const bucket = countDone(d.lists.bucket_2027)
    const photos = Object.keys(d.memories).length
    const journaled = Object.keys(d.meta.days?.d || {}).length
    const studied = Object.keys(d.meta.study?.d || {}).length
    const moments = Object.values(d.relationship).reduce((t, r) => t + (r.log || []).filter((x) => x.text).length, 0)
    const topMood = MOODS.map(([n]) => [n, moodCount[n]]).sort((a, b) => b[1] - a[1])[0]
    const monthMoods = Array.from({ length: 12 }, (_, i) => {
      const days = d.moods[monthKey(i + 1)]?.days || {}
      const c = Object.fromEntries(MOODS.map(([n]) => [n, 0]))
      for (const m of Object.values(days)) if (m in c) c[m] += 1
      return { c, total: Object.values(c).reduce((a, b) => a + b, 0) }
    })
    const mTop = Math.max(1, ...monthMoods.map((r) => r.total))
    // average habits ticked on the days of each mood, across the year
    const habitByMood = MOODS.map(([n]) => {
      let sumH = 0, nDays = 0
      for (let m = 1; m <= 12; m++) {
        const hd = d.habits[monthKey(m)]
        const list = listFor(m)
        if (!list.length) continue
        for (const [dd, mood] of Object.entries(d.moods[monthKey(m)]?.days || {})) {
          if (mood !== n) continue
          nDays += 1
          sumH += list.filter((h) => (hd.checks?.[h.id] || []).includes(Number(dd))).length
        }
      }
      return [n, nDays ? sumH / nDays : null, nDays]
    }).filter((x) => x[1] != null)
    const pctTop = Math.max(1, ...habitPct.map((p) => p || 0))
    body = (
      <>
        <div className="ysum">
          <div className="tile"><small>days written</small><b>{journaled}</b></div>
          <div className="tile"><small>study days</small><b>{studied}</b></div>
          <div className="tile"><small>goals done</small><b>{goals.done}/{goals.total}</b></div>
          <div className="tile"><small>bucket list</small><b>{bucket.done}/{bucket.total}</b></div>
          <div className="tile"><small>photos</small><b>{photos}</b></div>
          <div className="tile"><small>best habit streak</small><b>{bestStreak}</b></div>
          <div className="tile"><small>moods logged</small><b>{moodTotal}</b></div>
          <div className="tile"><small>relationship moments</small><b>{moments}</b></div>
        </div>

        <div className="rgrid">
        <div>
        <h2 className="sec">habits, by month</h2>
        <div className="ybars single" role="img" aria-label="Average habit completion for each month">
          {habitPct.map((p, i) => (
            <div key={i} className="yb">
              <div className="cols"><i className="inc" style={{ height: `${((p || 0) / Math.max(pctTop, 1)) * 100}%` }} title={p == null ? 'no habits' : `${p}%`} /></div>
              <span>{SHORT[i]}</span><small>{p == null ? '-' : `${p}%`}</small>
            </div>
          ))}
        </div>

        </div>
        <div>
        <h2 className="sec">how the year felt</h2>
        {moodTotal === 0 ? <p className="status">No moods logged yet. Tap the circles on the mood page.</p> : (
          <>
            <div className="moodstack" role="img" aria-label="Share of each mood across the year">
              {MOODS.map(([n, c]) => moodCount[n] > 0 && <i key={n} style={{ flex: moodCount[n], background: c }} title={`${moodLabel(n)}: ${moodCount[n]}`} />)}
            </div>
            <p className="legend-dot">{MOODS.map(([n, c]) => <span key={n}><i className="sw" style={{ background: c }} />{moodLabel(n)} {moodCount[n]}</span>)}</p>
            <p className="status">Logged <b>{moodTotal}</b> days. Most common: <b>{topMood[0]}</b> ({topMood[1]} days).</p>
            <div className="mcols" role="img" aria-label="Moods for each month">
              {monthMoods.map((r, i) => (
                <div key={i} className="mcol">
                  <div className="stack">
                    {MOODS.map(([n, c]) => r.c[n] > 0 && <i key={n} style={{ height: `${(r.c[n] / mTop) * 100}%`, background: c }} title={`${SHORT[i]} ${moodLabel(n)}: ${r.c[n]}`} />)}
                  </div>
                  <span>{SHORT[i]}</span><small>{r.total || '-'}</small>
                </div>
              ))}
            </div>
            {habitByMood.length > 0 && (
              <>
                <h3 className="sub2">habits ticked on days when you felt...</h3>
                <div className="mhab">
                  {habitByMood.map(([n, avg, days]) => (
                    <div key={n} className="chipstat" style={{ borderColor: MOODS.find((m) => m[0] === n)[1] }}>
                      <b>{avg.toFixed(1)}</b><span>{moodLabel(n)} <small>({days} {days === 1 ? 'day' : 'days'})</small></span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        </div>
        </div>
        <h2 className="sec">money</h2>
        <div className="ysum">
          <div className="tile"><small>money in</small><b>{money(income)}</b></div>
          <div className="tile"><small>bills + expenses</small><b>{money(out)}</b></div>
          <div className={'tile' + (income - out < 0 ? ' neg' : '')}><small>saved</small><b>{money(income - out)}</b></div>
        </div>
        <p><Link className="pillink" to="/finance-year">full coin count</Link></p>
        <p className="status">Numbers come from what you filled in. Months you skipped count as zero.</p>
      </>
    )
  }

  return (
    <Page name="finance">
      <main className="page report">
        <div className="head"><h1>{YEAR} in review</h1></div>
        {(preview || before) && <div className="status">The year is not over yet. This is a live preview of {YEAR} so far.</div>}
        {error && <div className="status err" role="alert">{error}</div>}
        {!d && !error && <div className="status" role="status">adding it all up...</div>}
        {body}
      </main>
    </Page>
  )
}
