const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' }
export const HomeIcon = () => <svg {...base} width="18" height="18" style={{ stroke: 'var(--icon)' }}><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></svg>
export const CalendarIcon = () => <svg {...base} width="18" height="18" style={{ stroke: 'var(--icon)' }}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
export const PlusIcon = ({ size = 16 }) => <svg {...base} width={size} height={size}><path d="M12 5v14M5 12h14" /></svg>
export const CloseIcon = ({ size = 12 }) => <svg {...base} width={size} height={size}><path d="M6 6l12 12M18 6L6 18" /></svg>
export const CheckIcon = () => <svg {...base} width="12" height="12" strokeWidth="4"><path d="M5 13l4 4L19 7" /></svg>
export const NoteIcon = () => <svg {...base} width="12" height="12"><path d="M4 20l1-5L16 4l4 4L9 19z" /></svg>
export const CakeIcon = () => <svg {...base} width="18" height="18" style={{ stroke: 'var(--icon)' }} strokeWidth="2"><path d="M4 21h16v-8H4z" fill="#FF4F8B" /><path d="M4 16c3 2 5-2 8 0s5-2 8 0M12 13V8" /><path d="M12 3c2 2 1 4 0 4s-2-2 0-4z" fill="#FFB81F" /></svg>
export const StarIcon = () => <svg {...base} width="18" height="18" style={{ stroke: 'var(--icon)' }} strokeWidth="2"><path d="M12 2l3 7 7 .6-5.3 4.7 1.7 7.2L12 17.8 5.6 21.5l1.7-7.2L2 9.6 9 9z" fill="#FFB81F" /></svg>
export const SearchIcon = () => <svg {...base} width="18" height="18" style={{ stroke: 'var(--icon)' }}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
export const MoonIcon = () => <svg {...base} width="18" height="18" style={{ stroke: 'var(--icon)' }}><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" /></svg>
export const SunIcon = () => <svg {...base} width="18" height="18" style={{ stroke: 'var(--icon)' }}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" /></svg>
export const ChevronIcon = ({ dir = 'right' }) => <svg {...base} width="16" height="16" strokeWidth="3" style={{ transform: dir === 'left' ? 'scaleX(-1)' : undefined }}><path d="M9 5l7 7-7 7" /></svg>
