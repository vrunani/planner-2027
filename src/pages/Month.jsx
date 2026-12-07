import { Fragment } from 'react'
import { useNavigate } from 'react-router-dom'
import Page, { DocStatus, busy } from '../components/Page'
import TextCanvas from '../components/TextCanvas'
import { CakeIcon, StarIcon } from '../components/Icons'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'
import { useMarks } from '../hooks/useMarks'
import { MONTHS, YEAR, monthKey, monthWeeks, todayISO } from '../lib/dates'
import { uid4 } from '../lib/data'

const WEEK_COLORS = ['pink', 'yellow', 'teal', 'orange']

export default function Month({ month }) {
  const go = useNavigate()
  const period = monthKey(month)
  const doc = useAutosaveDoc(`canvases/monthCal_${period}`)
  const marks = useMarks('days')
  const today = todayISO()
  const boxes = doc.data.boxes || []
  const stickers = doc.data.stickers || []
  const save = (patch) => doc.save({ type: 'monthCal', period, ...patch })
  const addSticker = (kind) =>
    save({ stickers: [...stickers, { id: uid4('k'), kind, x: 0.42, y: 0.1 + (stickers.length % 8) * 0.06, label: '' }] })

  return (
    <Page name="month">
      <main className="page">
        <div className="head">
  <div className="hl">
    <span className="mo">{MONTHS[month - 1]}</span>
    <div className="tools">
      <button disabled={busy(doc)} onClick={() => addSticker('birthday')}><CakeIcon /> add birthday</button>
      <button disabled={busy(doc)} onClick={() => addSticker('important')}><StarIcon /> add important day</button>
      <DocStatus docs={doc} />
    </div>
  </div>
  <span className="yr">{YEAR}</span>
</div>
        <TextCanvas key={period} boxes={boxes} stickers={stickers} boxWidth={0.12} disabled={busy(doc)}
          onBoxes={(b) => save({ boxes: b })} onStickers={(s) => save({ stickers: s })}>
          <div className="cal">
            <div className="corner" />
            {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d) => <div key={d} className="dow">{d}</div>)}
            {monthWeeks(month).map((week, w) => (
              <Fragment key={week[0].iso}>
                <button className={`wk ${WEEK_COLORS[w % 4]}`} onClick={() => go(`/week/${week[0].iso}?m=${period}`)}>
                  <span>week {w + 1}</span>
                </button>
                {week.map((c, i) => (
                  <div key={c.iso} className={'cell' + (!c.inMonth ? ' blank' : i > 4 ? ' we' : '') + (c.iso === today ? ' now' : '') + (c.inMonth && marks[c.iso] ? ' has' : '')}>
                    {c.inMonth
                      ? <button className="n" onClick={() => go(`/day/${c.iso}`)}>{c.day}</button>
                      : <span className="n faded">{c.day}</span>}
                  </div>
                ))}
              </Fragment>
            ))}
          </div>
        </TextCanvas>
      </main>
    </Page>
  )
}
