import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import Login from './pages/Login'
import Cover from './pages/Cover'
import ErrorBoundary from './components/ErrorBoundary'
import Shell from './components/Shell'

// Each page is its own file, downloaded the first time you open it.
const Index = lazy(() => import('./pages/Index'))
const Calendar = lazy(() => import('./pages/Calendar'))
const StudyCalendar = lazy(() => import('./pages/Calendar').then((m) => ({ default: m.StudyCalendar })))
const Month = lazy(() => import('./pages/Month'))
const Daily = lazy(() => import('./pages/Daily'))
const Weekly = lazy(() => import('./pages/Weekly'))
const Study = lazy(() => import('./pages/Study'))
const Goals = lazy(() => import('./pages/Goals'))
const Bucket = lazy(() => import('./pages/Bucket'))
const Memories = lazy(() => import('./pages/Memories'))
const Reflections = lazy(() => import('./pages/Notes').then((m) => ({ default: m.Reflections })))
const BrainDump = lazy(() => import('./pages/Notes').then((m) => ({ default: m.BrainDump })))
const Relationship = lazy(() => import('./pages/Relationship'))
const Mood = lazy(() => import('./pages/Mood'))
const Habits = lazy(() => import('./pages/Habits'))
const Finance = lazy(() => import('./pages/Finance'))
const FinanceYear = lazy(() => import('./pages/FinanceYear'))
const Search = lazy(() => import('./pages/Search'))
const Review = lazy(() => import('./pages/Review'))

function MonthRoute({ page: Component }) {
  const m = Number(useParams().m)
  if (!Number.isInteger(m) || m < 1 || m > 12) return <Navigate to="/index" replace />
  return <Component key={m} month={m} />
}

export default function App() {
  const { user, ready } = useAuth()
  if (!ready) return <div className="center">loading...</div>
  if (!user) return <Login />
  const monthly = [['month', Month], ['reflections', Reflections], ['dump', BrainDump], ['relationship', Relationship], ['mood', Mood], ['habits', Habits], ['finance', Finance]]
  return (
    <Shell>
    <ErrorBoundary>
      <Suspense fallback={<div className="center">loading...</div>}>
        <Routes key={user.uid}>
          <Route path="/" element={<Cover />} />
          <Route path="/index" element={<Index />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/day/:date" element={<Daily />} />
          <Route path="/week/:mondayDate" element={<Weekly />} />
          <Route path="/study" element={<StudyCalendar />} />
          <Route path="/study/:date" element={<Study />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/bucket" element={<Bucket />} />
          <Route path="/memories" element={<Memories />} />
          <Route path="/search" element={<Search />} />
          <Route path="/review" element={<Review />} />
          <Route path="/finance-year" element={<FinanceYear />} />
          {monthly.map(([path, page]) => <Route key={path} path={`/${path}/:m`} element={<MonthRoute page={page} />} />)}
          <Route path="*" element={<Navigate to="/index" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
    </Shell>
  )
}
