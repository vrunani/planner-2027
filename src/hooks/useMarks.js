import { useEffect } from 'react'
import { useAutosaveDoc } from './useAutosaveDoc'
import { DEL } from '../lib/data'

/**
 * Small index doc users/{uid}/meta/{kind} = { d: { 'YYYY-MM-DD': 1 } }.
 * It lets calendars show a dot on days with content using ONE read instead of 365.
 */
export function useMarks(kind) {
  const doc = useAutosaveDoc(`meta/${kind}`)
  return doc.data.d || {}
}

/** Keeps the index in step with a day page. Call it from the day page with `has`. */
export function useDayMark(kind, date, has, ready) {
  const idx = useAutosaveDoc(`meta/${kind}`)
  const marked = Boolean(idx.data.d?.[date])
  useEffect(() => {
    if (!ready || idx.loading || idx.error || has === marked) return
    idx.save({ d: { [date]: has ? 1 : DEL } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, idx.loading, idx.error, has, marked, date])
  return idx.data.d || {}
}
