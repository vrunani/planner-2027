import Page, { DocStatus, busy } from '../components/Page'
import CheckList, { Progress } from '../components/CheckList'
import Art from '../components/Art'
import { ART } from '../lib/art'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'

const CATS = [
  ['career', 'Career & Studies', 'pink'],
  ['health', 'Health & Fitness', 'teal'],
  ['personal', 'Personal Life', 'yellow'],
  ['financial', 'Financial Goals', 'purple'],
  ['growth', 'Self Growth', 'mint'],
]
const SPARKS = [{ left: '6%', top: 70 }, { right: '7%', top: 110 }, { left: '4%', top: '55%' }, { right: '4%', top: '62%' }]

export default function Goals() {
  const doc = useAutosaveDoc('lists/yearly_2027')
  const A = ART.goals
  const all = CATS.flatMap(([id]) => doc.data.categories?.[id] || [])
  return (
    <Page name="goals">
      <main className="page">
        {SPARKS.map((s, i) => <span key={i} className="spark" style={s}><Art svg={A[i]} /></span>)}
        <div className="jarwrap">
          <div className="rays"><Art svg={A[4]} /></div>
          <div className="lid"><div className="label">Yearly Goals <Art svg={A[5]} /></div></div>
          <div className="neck" />
          <div className="jar">
            <DocStatus docs={doc} />
            <div className="overall"><Progress items={all} label="All goals" /></div>
            <div className="cards">
              {CATS.map(([id, title, color], i) => {
                const items = doc.data.categories?.[id]
                return (
                  <section key={id} className={`card ${color}`}>
                    <h2><Art svg={A[6 + i]} /><span>{title}</span></h2>
                    <Progress items={items} label={`${title} progress`} />
                    <CheckList items={items} minRows={4} label={`${title} goal`} disabled={busy(doc)} withDue
                      onChange={(list) => doc.save({ categories: { [id]: list } })} />
                  </section>
                )
              })}
            </div>
            <div className="bow"><Art svg={A[11]} /></div>
          </div>
          <div className="tag">Plan it. Achieve it.</div>
        </div>
      </main>
    </Page>
  )
}
