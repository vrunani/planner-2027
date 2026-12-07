import { YEAR, daysIn } from './dates'

/** Days of this month that count so far: all of a past month, none of a future one. */
export function elapsedDays(month) {
  const now = new Date()
  if (now.getFullYear() < YEAR) return 0
  if (now.getFullYear() > YEAR) return daysIn(month)
  const cur = now.getMonth() + 1
  return month < cur ? daysIn(month) : month > cur ? 0 : now.getDate()
}

/** done / % / best streak / current streak for one habit, inside one month. */
export function habitStats(list = [], month) {
  const total = daysIn(month)
  const elapsed = elapsedDays(month)
  const set = new Set(list.filter((d) => d >= 1 && d <= total))
  let best = 0, run = 0
  for (let d = 1; d <= total; d++) { run = set.has(d) ? run + 1 : 0; best = Math.max(best, run) }
  // A day that is not ticked yet does not break the current streak.
  let d = elapsed
  if (d && !set.has(d)) d -= 1
  let current = 0
  while (d >= 1 && set.has(d)) { current += 1; d -= 1 }
  const limit = elapsed || total // a month that has not started yet counts all its days
  const counted = [...set].filter((x) => x <= limit).length
  return { done: set.size, pct: Math.round((counted / limit) * 100), best, current, elapsed }
}
