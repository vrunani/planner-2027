import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Page from '../components/Page'
import { loadEntries } from '../lib/searchIndex'
import { friendly } from '../lib/errors'

const norm = (s) => s.toLowerCase()

function Snippet({ text, q }) {
  const i = norm(text).indexOf(norm(q))
  if (i < 0) return <>{text.slice(0, 120)}</>
  const from = Math.max(0, i - 40)
  return (
    <>
      {from > 0 && '…'}{text.slice(from, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length, i + q.length + 80)}
    </>
  )
}

export default function Search() {
  const { user } = useAuth()
  const [entries, setEntries] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('all')

  useEffect(() => {
    let alive = true
    loadEntries(user.uid)
      .then((e) => alive && setEntries(e))
      .catch((e) => alive && setError(friendly(e, 'Could not load your pages. Connect to the internet and try again.')))
    return () => { alive = false }
  }, [user.uid])

  const query = q.trim()
  const kinds = useMemo(() => ['all', ...new Set((entries || []).map((e) => e.kind))], [entries])
  const hits = useMemo(() => {
    if (!entries || query.length < 2) return []
    return entries.filter((e) => (kind === 'all' || e.kind === kind) && norm(e.text).includes(norm(query)))
  }, [entries, query, kind])

  return (
    <Page name="search">
      <main className="page">
        <div className="head"><h1>search</h1></div>
        <input className="searchbox" autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="search notes, to-dos, goals, captions..." aria-label="Search your planner" />
        {error && <div className="status err" role="alert">{error}</div>}
        {!entries && !error && <div className="status" role="status">reading your planner...</div>}
        {entries && (
          <>
            <div className="kinds">
              {kinds.map((k) => <button key={k} className={k === kind ? 'on' : ''} onClick={() => setKind(k)}>{k}</button>)}
            </div>
            {query.length < 2 && <p className="status">Type at least 2 letters. {entries.length} pages with text.</p>}
            {query.length >= 2 && <p className="status" role="status">{hits.length} {hits.length === 1 ? 'result' : 'results'}{hits.length > 60 ? ' (showing 60)' : ''}</p>}
            <ul className="hits">
              {hits.slice(0, 60).map((h, i) => (
                <li key={`${h.to}-${i}`}>
                  <Link to={h.to}><span className="tag">{h.kind}</span><b>{h.label}</b><small><Snippet text={h.text} q={query} /></small></Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </Page>
  )
}
