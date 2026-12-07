import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'

/**
 * Habits live in one year-wide list: meta/habits = { list: { id: { name, color, order, from, until } } }.
 * A habit shows in month m when from <= m < until. It carries forward on its own.
 * Removing it in month m sets until = m: gone from m onwards, still there in earlier months.
 * Ticks stay in each month's doc (habits/YYYY-MM.checks).
 */
export const NEVER = 13

export function habitsForMonth(defs, month) {
  return Object.entries(defs || {})
    .map(([id, h]) => ({ id, ...h }))
    .filter((h) => h.from <= month && month < (h.until || NEVER))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

/** For an account made before this list existed: build it from the month documents. */
export async function seedFromMonths(uid) {
  const snap = await getDocs(collection(db, 'users', uid, 'habits'))
  const months = snap.docs
    .map((d) => ({ m: Number(d.id.split('-')[1]), habits: d.data().habits || [] }))
    .filter((x) => x.m >= 1 && x.m <= 12)
    .sort((a, b) => a.m - b.m)
  if (!months.length) return null
  const list = {}
  for (const { m, habits } of months) {
    for (const h of habits) if (!list[h.id]) list[h.id] = { name: h.name, color: h.color, order: h.order ?? 0, from: m, until: NEVER }
  }
  // gone from a month document that exists = removed there
  for (const [id, h] of Object.entries(list)) {
    const gap = months.find((x) => x.m > h.from && !x.habits.some((k) => k.id === id))
    if (gap) h.until = gap.m
  }
  return { list }
}
