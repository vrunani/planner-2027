import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { SHORT, currentMonth, todayPath } from '../lib/dates'
import { applyTheme, getTheme } from '../lib/theme'
import { HomeIcon, CalendarIcon, SearchIcon, MoonIcon, SunIcon } from './Icons'

export default function TopBar() {
  const go = useNavigate()
  const m = currentMonth()
  const [theme, setTheme] = useState(getTheme)
  const flip = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }
  return (
    <div className="topbar">
      <div className="quick">
        <button className="icon-btn" aria-label="Home" onClick={() => go('/index')}><HomeIcon /></button><span className="sep" />
        <button className="icon-btn" aria-label="Calendar" onClick={() => go('/calendar')}><CalendarIcon /></button><span className="sep" />
        <button className="chip today" onClick={() => go(todayPath())}>today</button>
        <button className="chip pink" onClick={() => go('/study')}>nerd</button>
        <button className="chip teal" onClick={() => go(`/habits/${m}`)}>streaks</button>
        <button className="chip orange" onClick={() => go(`/finance/${m}`)}>coins</button>
        <button className="chip purple" onClick={() => go(`/mood/${m}`)}>vibes</button><span className="sep" />
        <button className="icon-btn" aria-label="find" title="find" onClick={() => go('/search')}><SearchIcon /></button>
        <button className="icon-btn" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to night mode'} onClick={flip}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
        <button className="chip plain" onClick={() => signOut(auth)}>bye</button>
      </div>
      <nav className="months-nav">
        {SHORT.map((s, i) => <NavLink key={s} to={`/month/${i + 1}`} className="tab">{s}</NavLink>)}
      </nav>
    </div>
  )
}
