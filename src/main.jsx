import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './hooks/useAuth'
import { configured } from './firebase'
import { applyTheme, getTheme } from './lib/theme'
import './styles/global.css'
import './styles/index.css'
import './styles/calendar.css'
import './styles/month.css'
import './styles/daily.css'
import './styles/weekly.css'
import './styles/study.css'
import './styles/habits.css'
import './styles/finance.css'
import './styles/mood.css'
import './styles/relationship.css'
import './styles/reflect.css'
import './styles/dump.css'
import './styles/bucket.css'
import './styles/goals.css'
import './styles/memories.css'
import './styles/app.css'
import './styles/extras.css'
import './styles/shell.css'

applyTheme(getTheme())

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('Offline mode unavailable', e)))
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {configured ? (
      <BrowserRouter><AuthProvider><App /></AuthProvider></BrowserRouter>
    ) : (
      <div className="center"><div className="login"><h1>setup needed</h1><p>Copy .env.example to .env. Add your Firebase keys. Restart the app. See README.md.</p></div></div>
    )}
  </React.StrictMode>,
)
