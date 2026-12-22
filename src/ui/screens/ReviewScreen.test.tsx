import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ReviewScreen } from './ReviewScreen'
import { saveProgress } from '../../state/db'
import { DEFAULT_SETTINGS } from '../../state/settings'

beforeEach(() => {
  localStorage.clear()
})

describe('ReviewScreen', () => {
  it('lista kana flojos ordenados por nota', async () => {
    await saveProgress({
      'あ': { kanaId: 'あ', status: 'learning', bestScore: 45, freeAttempts: 0, guidedAttempts: 0, lastPracticed: 1 },
      'い': { kanaId: 'い', status: 'learning', bestScore: 20, freeAttempts: 0, guidedAttempts: 0, lastPracticed: 1 },
    })
    render(<ReviewScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect(await screen.findByText(/\(i\) — 20\/100/)).toBeInTheDocument()
    expect(screen.getByText(/\(a\) — 45\/100/)).toBeInTheDocument()
    const labels = screen.getAllByText(/—/).map((el) => el.textContent)
    expect(labels[0]).toBe('(i) — 20/100')
    expect(labels[1]).toBe('(a) — 45/100')
  })
})
