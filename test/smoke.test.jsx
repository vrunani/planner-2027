// @vitest-environment jsdom
import './mockFirebase'
import { store, notifyAll } from './mockFirebase'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent, cleanup, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../src/App'
import { markDirty } from '../src/lib/dirty'

window.scrollTo = () => {}
window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
const errors = []
beforeEach(() => { cleanup(); store.clear(); errors.length = 0; localStorage.clear(); vi.spyOn(console, 'error').mockImplementation((...a) => errors.push(a.map(String).join(' '))) })
const at = (path) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
const settle = async () => { await act(async () => { await new Promise((r) => setTimeout(r, 150)) }) }

const ROUTES = ['/', '/index', '/calendar', '/study', '/month/3', '/day/2027-03-05', '/week/2027-03-01', '/study/2027-03-05', '/goals', '/bucket', '/memories',
  '/reflections/3', '/dump/3', '/relationship/3', '/mood/3', '/habits/3', '/finance/3', '/finance-year', '/search', '/review']

describe('every page renders without errors', () => {
  for (const r of ROUTES) it(r, async () => {
    const { container } = at(r)
    await settle()
    expect(container.querySelector('.topbar')).toBeTruthy()
    expect(errors.filter((e) => !/not wrapped in act/.test(e))).toEqual([])
  })
})

describe('behaviour', () => {
  it('daily: add row, carry-over, dot index', async () => {
    store.set('users/u1/days/2027-03-04', { todos: [{ id: 't1', text: 'call mom', done: false }, { id: 't2', text: 'done thing', done: true }] })
    at('/day/2027-03-05')
    await settle()
    expect(screen.getAllByLabelText(/^To-do \d+$/)).toHaveLength(8)
    fireEvent.click(screen.getByText(/\+ line/))
    await settle()
    expect(screen.getAllByLabelText(/^To-do \d+$/)).toHaveLength(9)
    fireEvent.click(screen.getByText(/bring forward/))
    await settle()
    expect(screen.getByLabelText('To-do 1').value).toBe('call mom')
    await act(async () => { await new Promise((r) => setTimeout(r, 900)) })
    expect(store.get('users/u1/days/2027-03-05').todos[0].text).toBe('call mom')
    expect(store.get('users/u1/meta/days').d['2027-03-05']).toBe(1)
  })

  it('habits: count and longest streak at the end of the row, 100% fix', async () => {
    store.set('users/u1/habits/2027-03', { habits: [{ id: 'h1', name: 'water', color: '#18B3A6', order: 0 }], checks: { h1: [1, 2, 3, 5] } })
    const { container } = at('/habits/3')
    await settle()
    const ends = [...container.querySelectorAll('.row .endv')].map((e) => e.textContent).filter(Boolean)
    expect(ends).toEqual(['4', '3'])
    expect(container.querySelector('.hsum')).toBeNull()
  })

  it('habits carry forward, and removing stops it from that month on', async () => {
    store.set('users/u1/habits/2027-03', { habits: [{ id: 'h1', name: 'water', color: '#18B3A6', order: 0 }], checks: { h1: [1] } })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const first = at('/habits/6')
    await settle()
    expect(screen.getByLabelText('Remove water')).toBeTruthy()      // carried from March into June
    fireEvent.click(screen.getByLabelText('Remove water'))
    await act(async () => { await new Promise((r) => setTimeout(r, 900)) })
    expect(store.get('users/u1/meta/habits').list.h1.until).toBe(6)
    first.unmount()
    const may = at('/habits/5')
    await settle()
    expect(screen.queryByLabelText('Remove water')).toBeTruthy()    // still in May
    may.unmount()
    at('/habits/7')
    await settle()
    expect(screen.queryByLabelText('Remove water')).toBeNull()      // gone from June onwards
  })

  it('finance: category budget turns over-limit', async () => {
    store.set('users/u1/finance/2027-03', { expenses: [{ id: 'e1', label: 'lunch', amount: 500, cat: 'food' }], budgets: { food: 300 } })
    const { container } = at('/finance/3')
    await settle()
    expect(container.querySelector('.bg.over')).toBeTruthy()
  })

  it('goals: progress and deadline', async () => {
    store.set('users/u1/lists/yearly_2027', { categories: { career: [{ id: 'g1', text: 'a', done: true, order: 0 }, { id: 'g2', text: 'b', done: false, order: 1, due: '2027-06-01' }] } })
    at('/goals')
    await settle()
    expect(screen.getAllByText('1/2 done').length).toBeGreaterThan(0)
    expect(screen.getByLabelText('Deadline for b').value).toBe('2027-06-01')
  })

  it('memories: reads only existing docs and shows photos', async () => {
    store.set('users/u1/memories/slot_03', { slot: 3, photoUrl: 'https://x/y.jpg?alt=media', caption: 'hi', storagePath: 'users/u1/memories/slot_03.jpg' })
    const { container } = at('/memories')
    await settle()
    expect(container.querySelectorAll('.ph.filled')).toHaveLength(1)
    fireEvent.click(container.querySelector('.ph.filled'))
    fireEvent.click(screen.getByText('remove photo'))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('search finds text across pages', async () => {
    store.set('users/u1/days/2027-02-02', { notes: 'dentist appointment' })
    store.set('users/u1/memories/slot_01', { caption: 'dentist selfie' })
    markDirty()
    at('/search')
    await settle()
    fireEvent.change(screen.getByLabelText('Search your planner'), { target: { value: 'dentist' } })
    await settle()
    expect(screen.getByText(/2 results/)).toBeTruthy()
  })

  it('live sync: a change from another device appears', async () => {
    store.set('users/u1/days/2027-04-01', { notes: 'first' })
    at('/day/2027-04-01')
    await settle()
    expect(screen.getByLabelText('Notes').value).toBe('first')
    await act(async () => { store.set('users/u1/days/2027-04-01', { notes: 'from phone' }); notifyAll() })
    await settle()
    expect(screen.getByLabelText('Notes').value).toBe('from phone')
    // unsent typing is never overwritten by an incoming change
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'typing here' } })
    await act(async () => { store.set('users/u1/days/2027-04-01', { notes: 'other device again' }); notifyAll() })
    expect(screen.getByLabelText('Notes').value).toBe('typing here')
  })

  it('reflections: click a cell and type, saved as cells', async () => {
    at('/reflections/3')
    await settle()
    expect(screen.getAllByLabelText(/^how it went, row \d+$/)).toHaveLength(6)
    fireEvent.change(screen.getByLabelText('how it went, row 1'), { target: { value: 'good month' } })
    fireEvent.click(screen.getByText(/\+ line/))
    await act(async () => { await new Promise((r) => setTimeout(r, 900)) })
    const saved = store.get('users/u1/canvases/reflect_2027-03')
    expect(saved.cells.a1).toBe('good month')
    expect(saved.rows).toBe(7)
  })

  it('brain dump has four columns of cells', async () => {
    const { container } = at('/dump/3')
    await settle()
    expect(container.querySelectorAll('.cellgrid .tbl')).toHaveLength(4)
  })

  it('daily: notes come before the schedule', async () => {
    const { container } = at('/day/2027-03-05')
    await settle()
    const notes = container.querySelector('.card.notes'), tt = container.querySelector('.tt')
    expect(notes.compareDocumentPosition(tt) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('mood page has no summary; the yearly review shows moods', async () => {
    store.set('users/u1/moods/2027-03', { days: { '01': 'happy', '02': 'happy', '03': 'sad' } })
    store.set('users/u1/habits/2027-03', { habits: [{ id: 'h1', name: 'w', color: '#18B3A6', order: 0 }], checks: { h1: [1, 2] } })
    const { container, unmount } = at('/mood/3')
    await settle()
    expect(container.querySelector('.msum')).toBeNull()
    unmount()
    const r = at('/review')
    await settle()
    expect(r.container.querySelectorAll('.mcol')).toHaveLength(12)
    expect(screen.getByText(/habits ticked on days when you felt/)).toBeTruthy()
  })

  it('cover shows the vision board and opens', async () => {
    const { container } = at('/')
    await settle()
    expect(container.querySelector('.cover-stage img').getAttribute('src')).toBe('/vision-board.jpg')
    fireEvent.click(screen.getByLabelText('Open the planner'))
    expect(container.querySelector('.sheet.open')).toBeTruthy()
  })

  it('finance: bills have categories, debts add up, tables scroll inside', async () => {
    store.set('users/u1/finance/2027-03', { bills: [{ id: 'b1', label: 'bus pass', amount: 800, cat: 'transport' }], expenses: [{ id: 'e1', label: 'lunch', amount: 100, cat: 'food' }] })
    store.set('users/u1/meta/debts', { items: [{ id: 'd1', label: 'Asha', amount: 500, kind: 'give' }, { id: 'd2', label: 'Ravi', amount: 1200, kind: 'take' }] })
    const { container } = at('/finance/3')
    await settle()
    expect(screen.getAllByLabelText('must-pays type').length).toBeGreaterThan(0)
    expect(container.querySelectorAll('.tbl .body').length).toBe(4)
    expect(container.textContent).toContain('500 / 1,200')
    expect(container.querySelector('.bg .v').textContent).toBeTruthy()
  })
})
