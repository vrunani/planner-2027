import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useAutosaveDoc } from '../hooks/useAutosaveDoc'
import Page, { DocStatus, busy } from '../components/Page'
import Art from '../components/Art'
import { ART } from '../lib/art'
import { currentMonth } from '../lib/dates'
import { compressImage } from '../lib/image'
import { friendly } from '../lib/errors'
import { putImage } from '../lib/storage'
import { downloadJSON, exportAll } from '../lib/exportData'
import { useInstall } from '../hooks/useInstall'

export default function Index() {
  const { user } = useAuth()
  const doc = useAutosaveDoc('')
  const input = useRef(null)
  const [state, setState] = useState('')
  const url = doc.data.settings?.homeImageUrl
  const m = currentMonth()
  const install = useInstall()
  const [backup, setBackup] = useState('')

  const backupNow = async () => {
    setBackup('Collecting your planner...')
    try {
      const data = await exportAll(user.uid)
      downloadJSON(data, `planner-2027-backup-${new Date().toISOString().slice(0, 10)}.json`)
      setBackup('Backup saved to your downloads.')
    } catch (err) {
      console.error(err)
      setBackup(friendly(err, 'Backup failed. Connect to the internet and try again.'))
    }
  }

  const upload = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setState('uploading...')
    try {
      const blob = await compressImage(file)
      const url = await putImage(`users/${user.uid}/home/cover.jpg`, blob)
      doc.save({ settings: { homeImageUrl: `${url}${url.includes('?') ? '&' : '?'}v=${Date.now()}`, year: 2027 } }, { now: true })
      setState('')
    } catch (err) {
      console.error(err)
      setState(friendly(err, 'Photo upload failed. Please try again.'))
    }
  }

  return (
    <Page name="index">
      <main className="page">
        <section className="photo-wrap">
          <div className="polaroid">
            <div className="tape" />
            <button type="button" className="photo" disabled={busy(doc)} onClick={() => input.current.click()} aria-label="Change photo">
              {url ? <img src={url} alt="Home" /> : <span>your photo<br />goes here</span>}
            </button>
            <div className="caption">Plan · Dream · Achieve</div>
          </div>
          <input ref={input} type="file" accept="image/*" hidden onChange={upload} />
          {state && <p role="status">{state}</p>}
          <DocStatus docs={doc} />
        </section>
        <div className="divider" />
        <section className="index">
          <span className="crown"><Art svg={ART.index[0]} /></span>
          <h1>my book</h1>
          <div className="row top">
            <span />
            <div className="pills">
              <Link className="pill big p1" to="/calendar">the year</Link>
              <Link className="pill big p2" to="/study">study corner</Link>
            </div>
          </div>
          <div className="row top">
            <span className="label">my stuff</span>
            <div className="pills">
              <Link className="pill big p3" to="/goals">big dreams</Link>
              <Link className="pill big p4" to="/bucket">someday list</Link>
              <Link className="pill big p1" to="/memories">polaroids</Link>
            </div>
          </div>
          <div className="row top">
            <span className="label">this month</span>
            <div className="pills">
              <Link className="pill big p2" to={`/reflections/${m}`}>looking back</Link>
              <Link className="pill big p3" to={`/relationship/${m}`}>our story</Link>
              <Link className="pill big p4" to={`/dump/${m}`}>head spill</Link>
            </div>
          </div>
          <div className="row top">
            <span className="label">handy bits</span>
            <div className="pills">
              <Link className="pill big p2" to="/search">find it</Link>
              <Link className="pill big p3" to="/review">year recap</Link>
              <Link className="pill big p4" to={`/finance-year`}>coin count</Link>
            </div>
          </div>
          <div className="row top">
            <span className="label">safe copy</span>
            <div className="pills">
              <button type="button" className="pill big p1" onClick={backupNow}>save my book</button>
              {install.available && <button type="button" className="pill big p2" onClick={install.prompt}>install app</button>}
            </div>
          </div>
          {backup && <p className="status" role="status">{backup}</p>}
          <p className="status">Your planner is saved live in your Firebase account. The backup is an extra copy as a file.</p>
        </section>
      </main>
    </Page>
  )
}
