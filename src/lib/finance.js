export const CATS = [
  ['food', 'food', '#FF7A45'],
  ['transport', 'transport', '#6FB1FF'],
  ['shopping', 'shopping', '#FF4F8B'],
  ['health', 'health', '#18B3A6'],
  ['fun', 'fun', '#9B7BE0'],
  ['study', 'study', '#FFB81F'],
  ['other', 'other', '#8a8577'],
]
export const CAT_COLOR = Object.fromEntries(CATS.map(([id, , c]) => [id, c]))
export const catOf = (row) => (CAT_COLOR[row.cat] ? row.cat : 'other')

export const sum = (list = []) => Math.round(list.reduce((t, r) => t + (Number(r.amount) || 0), 0) * 100) / 100
export const money = (n) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 })

export function totalsOf(d = {}) {
  const income = sum(d.income), bills = sum(d.bills), expenses = sum(d.expenses)
  return { income, bills, expenses, net: Math.round((income - bills - expenses) * 100) / 100 }
}

/** Spending per category for the expenses list. */
export function byCategory(...lists) {
  const out = Object.fromEntries(CATS.map(([id]) => [id, 0]))
  for (const list of lists) for (const r of list || []) out[catOf(r)] += Number(r.amount) || 0
  return out
}

/** Debts: kind 'give' = I owe someone, 'take' = someone owes me. */
export const DEBT_KINDS = [['give', 'I owe'], ['take', 'owed to me']]
export function debtTotals(items = []) {
  let give = 0, take = 0
  for (const r of items) {
    const v = Number(r.amount) || 0
    if (r.kind === 'take') take += v
    else give += v
  }
  return { give: Math.round(give * 100) / 100, take: Math.round(take * 100) / 100 }
}
