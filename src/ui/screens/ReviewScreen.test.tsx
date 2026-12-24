import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReviewScreen } from './ReviewScreen'
import { saveProgress } from '../../state/db'
import { DEFAULT_SETTINGS } from '../../state/settings'
import { allKanaChars } from '../../data/kana'

const entry = (kanaId: string, bestScore: number, lastPracticed: number, extra: Partial<{ freeAttempts: number; status: 'learning' | 'mastered' }> = {}) => ({
  kanaId,
  status: extra.status ?? ('learning' as const),
  bestScore,
  freeAttempts: extra.freeAttempts ?? 0,
  guidedAttempts: 0,
  lastPracticed,
})

beforeEach(() => {
  localStorage.clear()
})

describe('ReviewScreen', () => {
  it('lista kana flojos ordenados por nota (katakana por defecto)', async () => {
    await saveProgress({
      'ア': entry('ア', 45, 1),
      'イ': entry('イ', 20, 1),
    })
    render(<ReviewScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    const labels = (await screen.findAllByText(/—/)).map((el) => el.textContent)
    expect(labels).toEqual(['(i) — 20/100', '(a) — 45/100'])
  })

  it('prioriza kana estancos (sin practicar en 3 días)', async () => {
    await saveProgress({
      'ア': entry('ア', 90, 1),
      'イ': entry('イ', 45, Date.now()),
    })
    render(<ReviewScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    const labels = (await screen.findAllByText(/—/)).map((el) => el.textContent)
    expect(labels[0]).toBe('(a) — 90/100')
    expect(labels[1]).toBe('(i) — 45/100')
  })

  it('excluye los kana dominados', async () => {
    await saveProgress({
      'ア': entry('ア', 90, 1, { freeAttempts: 3, status: 'mastered' }),
      'イ': entry('イ', 20, 1),
    })
    render(<ReviewScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    const labels = (await screen.findAllByText(/—/)).map((el) => el.textContent)
    expect(labels).toEqual(['(i) — 20/100'])
  })

  it('al pulsar un kana llama a onPractice con ese kana', async () => {
    const user = userEvent.setup()
    const onPractice = vi.fn()
    await saveProgress({ 'イ': entry('イ', 20, 1) })
    render(<ReviewScreen settings={DEFAULT_SETTINGS} onPractice={onPractice} />)
    await user.click(await screen.findByRole('button', { name: /\(i\)/ }))
    expect(onPractice).toHaveBeenCalledWith({
      kana: expect.objectContaining({ id: 'イ' }),
    })
  })

  it('en hiragana solo muestra el progreso hiragana', async () => {
    await saveProgress({
      'あ': entry('あ', 30, 1),
      'ア': entry('ア', 60, 1),
    })
    render(<ReviewScreen settings={{ ...DEFAULT_SETTINGS, script: 'hiragana' }} onPractice={() => {}} />)
    const labels = (await screen.findAllByText(/—/)).map((el) => el.textContent)
    expect(labels).toEqual(['(a) — 30/100'])
  })

  it('sin kana practicados muestra el estado vacío', async () => {
    render(<ReviewScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect(await screen.findByText('¡Nada que repasar por ahora!')).toBeInTheDocument()
    expect(screen.queryByText(/—/)).not.toBeInTheDocument()
  })

  it('como máximo lista 30 kana', async () => {
    const stored: Record<string, ReturnType<typeof entry>> = {}
    allKanaChars('katakana').forEach((c, i) => {
      stored[c] = entry(c, 10 + i, Date.now())
    })
    await saveProgress(stored)
    render(<ReviewScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect(await screen.findAllByRole('button')).toHaveLength(30)
  })

  it('oculta el romaji si el ajuste está desactivado', async () => {
    await saveProgress({ 'イ': entry('イ', 20, 1) })
    render(<ReviewScreen settings={{ ...DEFAULT_SETTINGS, romaji: false }} onPractice={() => {}} />)
    expect(await screen.findByText('20/100')).toBeInTheDocument()
    expect(screen.queryByText(/\(i\)/)).not.toBeInTheDocument()
  })
})
