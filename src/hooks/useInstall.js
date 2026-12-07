import { useEffect, useState } from 'react'

/** Lets the app show its own "install" button where the browser supports it. */
export function useInstall() {
  const [event, setEvent] = useState(null)
  useEffect(() => {
    const on = (e) => { e.preventDefault(); setEvent(e) }
    const done = () => setEvent(null)
    window.addEventListener('beforeinstallprompt', on)
    window.addEventListener('appinstalled', done)
    return () => { window.removeEventListener('beforeinstallprompt', on); window.removeEventListener('appinstalled', done) }
  }, [])
  return {
    available: Boolean(event),
    prompt: async () => { if (!event) return; event.prompt(); await event.userChoice.catch(() => {}); setEvent(null) },
  }
}
