import { useEffect, useRef, useState } from 'react'
import { uid4 } from '../lib/data'
import { CloseIcon, CakeIcon, StarIcon } from './Icons'

const clamp = (v, max) => Math.min(Math.max(v, 0), Math.max(max, 0))
const round = (v) => Math.round(v * 10000) / 10000

/**
 * Free text boxes and stickers over any layout. x, y, w are fractions (0-1) of this container.
 * Empty boxes are never saved.
 */
export default function TextCanvas({ children, boxes = [], stickers = [], onBoxes, onStickers, boxWidth = 0.25, disabled, className = '' }) {
  const ref = useRef(null)
  const [draft, setDraft] = useState(null) // new box with no text yet
  const [drag, setDrag] = useState(null)

  const add = (e) => {
    if (disabled || e.target.closest('button, a, input, textarea, .tbox, .stk, [data-nocanvas]')) return
    // A click that only ends editing should not create another box.
    if (ref.current.dataset.editing) { delete ref.current.dataset.editing; return }
    const r = ref.current.getBoundingClientRect()
    setDraft({
      id: uid4('b'),
      x: round(clamp((e.clientX - r.left) / r.width, 1 - boxWidth)),
      y: round(clamp((e.clientY - r.top - 12) / r.height, 0.97)),
      w: boxWidth,
      text: '',
    })
  }
  const noteEditing = (e) => {
    if (!e.target.closest('.tbox') && document.activeElement?.closest('.tbox')) ref.current.dataset.editing = '1'
    else delete ref.current.dataset.editing
  }

  const startDrag = (e, item, kind) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const r = ref.current.getBoundingClientRect()
    const el = e.currentTarget.closest('.tbox, .stk').getBoundingClientRect()
    setDrag({ id: item.id, kind, r, dx: e.clientX - el.left, dy: e.clientY - el.top, w: el.width, h: el.height, x: item.x, y: item.y, moved: false })
  }
  const moveDrag = (e) => {
    if (!drag) return
    const { r } = drag
    setDrag({
      ...drag, moved: true,
      x: round(clamp((e.clientX - r.left - drag.dx) / r.width, 1 - drag.w / r.width)),
      y: round(clamp((e.clientY - r.top - drag.dy) / r.height, 1 - drag.h / r.height)),
    })
  }
  const endDrag = () => {
    if (!drag) return
    if (drag.moved) {
      const move = (i) => (i.id === drag.id ? { ...i, x: drag.x, y: drag.y } : i)
      if (drag.kind === 'sticker') onStickers(stickers.map(move))
      else if (draft?.id === drag.id) setDraft(move(draft))
      else onBoxes(boxes.map(move))
    }
    setDrag(null)
  }
  const handlers = (item, kind) => ({
    onPointerDown: (e) => startDrag(e, item, kind),
    onPointerMove: moveDrag,
    onPointerUp: endDrag,
    onPointerCancel: () => setDrag(null),
  })
  const pos = (i) => (drag?.id === i.id ? drag : i)

  const edit = (box, text) => {
    if (draft?.id === box.id) {
      if (!text) return
      setDraft(null)
      onBoxes([...boxes, { ...box, text }])
    } else onBoxes(boxes.map((b) => (b.id === box.id ? { ...b, text } : b)))
  }
  const blur = (box) => {
    if (draft?.id === box.id) setDraft(null)
    else if (!box.text.trim()) onBoxes(boxes.filter((b) => b.id !== box.id))
  }

  const all = draft ? [...boxes, draft] : boxes
  return (
    <div ref={ref} className={`canvas ${className}`} onPointerDownCapture={noteEditing} onClick={add}>
      {children}
      {all.map((b) => (
        <div key={b.id} className="tbox" style={{ left: `${pos(b).x * 100}%`, top: `${pos(b).y * 100}%`, width: `${(b.w || boxWidth) * 100}%` }}>
          <div className="grip" title="Drag to move" {...handlers(b, 'box')} />
          <TextArea value={b.text} autoFocus={draft?.id === b.id} onChange={(t) => edit(b, t)} onBlur={() => blur(b)} />
        </div>
      ))}
      {stickers.map((s) => (
        <div key={s.id} className={`stk ${s.kind}`} style={{ left: `${pos(s).x * 100}%`, top: `${pos(s).y * 100}%` }}>
          <span className="hold" title="Drag to move" {...handlers(s, 'sticker')}>{s.kind === 'birthday' ? <CakeIcon /> : <StarIcon />}</span>
          <input value={s.label} placeholder={s.kind === 'birthday' ? 'name' : 'what day'} maxLength={30} aria-label={`${s.kind} label`}
            size={Math.max(5, s.label.length)}
            onChange={(e) => onStickers(stickers.map((k) => (k.id === s.id ? { ...k, label: e.target.value } : k)))} />
          <button type="button" aria-label="Remove sticker" onClick={() => onStickers(stickers.filter((k) => k.id !== s.id))}><CloseIcon /></button>
        </div>
      ))}
    </div>
  )
}

function TextArea({ value, onChange, onBlur, autoFocus }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    const fit = () => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px` }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [value])
  return <textarea ref={ref} rows={1} value={value} autoFocus={autoFocus} aria-label="Note" onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
}
