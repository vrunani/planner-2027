import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import TopBar from './TopBar'

/**
 * The top bar stays put. Only the planner area below it changes and scrolls.
 * Nothing is scaled, so a page never jumps in size when something changes.
 */
export default function Shell({ children }) {
  const outer = useRef(null)
  const body = useRef(null)
  const { pathname } = useLocation()

  // New page: start at the top of the planner, not the browser window.
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0 }, [pathname])

  // Pages that fill the screen use --fit-h. It is the planner's own height plus the top bar and gaps.
  useLayoutEffect(() => {
    const o = outer.current, b = body.current
    if (!o || !b) return
    const set = () => {
  o.style.setProperty('--fit-h', `${b.clientHeight + 78}px`)
  o.style.setProperty('--sbw', `${b.offsetWidth - b.clientWidth}px`)
}
    set()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(set)
    ro.observe(b)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={outer} className={'shell' + (pathname === '/' ? ' on-cover' : '')}>
      <TopBar />
      <div ref={body} className="planner" id="planner">
        <div className="planner-in">{children}</div>
      </div>
    </div>
  )
}
