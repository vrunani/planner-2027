import { Suspense, lazy, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import TopBar from '../components/TopBar'

// The first page sits under the cover, so it is already there when the cover swings open.
const Index = lazy(() => import('./Index'))

export default function Cover() {
  const go = useNavigate()
  const [open, setOpen] = useState(false)
  const flip = () => {
    if (open) return
    setOpen(true)
    const quick = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setTimeout(() => go('/index', { replace: true }), quick ? 0 : 1500)
  }
  return (
    <div className="cover-stage">
      <div className="under" aria-hidden={!open}>
        <TopBar />
        <div className="under-body"><Suspense fallback={null}><Index /></Suspense></div>
      </div>
      <button className={'sheet' + (open ? ' open' : '')} onClick={flip} aria-label="Open the planner">
        <span className="face front">
          <img src="/vision-board.jpg" alt="" draggable="false" />
          <span className="spine" />
          <span className="badge"><b>2027</b><i>digital planner</i><em>tap to open</em></span>
        </span>
        <span className="face back" />
      </button>
    </div>
  )
}
