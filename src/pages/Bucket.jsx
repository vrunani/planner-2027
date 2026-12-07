import Page, { DocStatus, busy } from '../components/Page'
import CheckList, { Progress } from '../components/CheckList'
import Art from '../components/Art'
import { ART } from '../lib/art'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'

const BUCKETS = [['places', 'Places to go', 'pink'], ['things', 'Things to try', 'yellow'], ['joys', 'Little joys', 'teal']]

export default function Bucket() {
  const doc = useAutosaveDoc('lists/bucket_2027')
  const A = ART.bucket
  return (
    <Page name="bucket">
      <main className="page">
        <div className="head">
          <div className="l"><Art svg={A[0]} /></div>
          <div className="mid"><div className="title">My Bucket List</div><div className="sub">Dream it • Do it</div></div>
          <div className="r"><Art svg={A[1]} /><Art svg={A[2]} /></div>
        </div>
        <DocStatus docs={doc} />
        <div className="overall"><Progress items={BUCKETS.flatMap(([id]) => doc.data.categories?.[id] || [])} label="Whole bucket list" /></div>
        <div className="cols">
          {BUCKETS.map(([id, title, color], i) => (
            <section key={id} className={`col ${color}`}>
              <div className="bk"><Art svg={A[3 + i]} /><div className="label"><b>Bucket {i + 1}</b><span>({title})</span></div></div>
              <div className="card">
                <Progress items={doc.data.categories?.[id]} label={`${title} progress`} />
                <CheckList items={doc.data.categories?.[id]} minRows={7} label={title} disabled={busy(doc)}
                  onChange={(items) => doc.save({ categories: { [id]: items } })} />
              </div>
            </section>
          ))}
        </div>
        <div className="foot"><Art svg={A[6]} /><div className="pets"><Art svg={A[7]} /><Art svg={A[8]} /></div></div>
      </main>
    </Page>
  )
}
