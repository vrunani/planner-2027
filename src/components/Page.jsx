import { useOnline } from '../hooks/useOnline'

export default function Page({ name, children }) {
  return (
    <div className={`pg-${name}`}>
      {children}
    </div>
  )
}

/** Load and save errors show in the page. The save state is a small pill fixed to a corner, so nothing jumps. */
export function DocStatus({ docs }) {
  const online = useOnline()
  const list = Array.isArray(docs) ? docs : [docs]
  const failed = list.find((d) => d.error)
  const save = list.find((d) => d.saveError)
  if (failed) return <div className="status doc err" role="alert">{failed.error} <button onClick={failed.retry}>retry</button></div>
  if (save) return <div className="status doc err" role="alert">{save.saveError}</div>
  if (list.some((d) => d.loading)) return <div className="status doc" role="status">loading...</div>
  const saving = list.some((d) => d.saveState === 'saving')
  const saved = list.some((d) => d.saveState === 'saved')
  if (saving) return <div className={'savepill' + (online ? '' : ' off')} role="status">{online ? 'saving...' : 'offline · kept on this device'}</div>
  if (saved) return <div className="savepill ok" role="status">saved ✓</div>
  if (!online) return <div className="savepill off" role="status">offline</div>
  return null
}

export const busy = (d) => d.loading || Boolean(d.error)
