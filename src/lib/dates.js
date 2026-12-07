export const YEAR = 2027
export const MONTHS = ['january','february','march','april','may','june','july','august','september','october','november','december']
export const SHORT = MONTHS.map((m) => m.slice(0, 3))
export const DAY_NAMES = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
export const pad = (n) => String(n).padStart(2, '0')
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseISO = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return null
  const [y, m, d] = s.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return iso(date) === s ? date : null
}
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const dow = (d) => (d.getDay() + 6) % 7 // Monday = 0
export const mondayOf = (d) => addDays(d, -dow(d))
export const monthKey = (m) => `${YEAR}-${pad(m)}`
export const daysIn = (m) => new Date(YEAR, m, 0).getDate()
/** Full Monday-to-Sunday weeks that cover month m (1-12). */
export function monthWeeks(m) {
  const weeks = []
  let monday = mondayOf(new Date(YEAR, m - 1, 1))
  const last = new Date(YEAR, m - 1, daysIn(m))
  while (monday <= last) {
    weeks.push(Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i)
      return { date, iso: iso(date), day: date.getDate(), inMonth: date.getMonth() === m - 1 }
    }))
    monday = addDays(monday, 7)
  }
  return weeks
}
export const currentMonth = () => {
  const now = new Date()
  return now.getFullYear() === YEAR ? now.getMonth() + 1 : 1
}
export const todayISO = () => iso(new Date())
export const isToday = (s) => s === todayISO()
/** Link target for the "today" button. Before 2027 it opens 1 January. */
export const todayPath = () => {
  const t = todayISO()
  return `/day/${t.startsWith(String(YEAR)) ? t : `${YEAR}-01-01`}`
}
export const longDate = (s) => parseISO(s)?.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) || s
