import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PokedexScreen } from './PokedexScreen'
import { saveProgress } from '../../state/db'
import { DEFAULT_SETTINGS } from '../../state/settings'
import type { KanaProgress } from '../../state/progress'

const mastered = (kanaId: string): KanaProgress => ({
  kanaId,
  status: 'mastered',
  bestScore: 90,
  freeAttempts: 3,
  guidedAttempts: 0,
  lastPracticed: Date.now(),
})

beforeEach(() => {
  localStorage.clear()
})

describe('PokedexScreen', () => {
  it('muestra el contador de capturas (progreso en hiragana cuenta para el nombre katakana)', async () => {
    await saveProgress({
      'ひ': mastered('ひ'), 'か': mastered('か'), 'ち': mastered('ち'), 'ゆ': mastered('ゆ'), 'う': mastered('う'),
    })
    render(<PokedexScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect(await screen.findByText(/1 \/ 151/)).toBeInTheDocument()
    expect(screen.getByText('ピカチュウ')).toBeInTheDocument()
  })

  it('la ficha de un Pokémon capturado permite practicar su nombre con kana base', async () => {
    const user = userEvent.setup()
    const onPractice = vi.fn()
    await saveProgress({
      'ひ': mastered('ひ'), 'か': mastered('か'), 'ち': mastered('ち'), 'ゆ': mastered('ゆ'), 'う': mastered('う'),
    })
    render(<PokedexScreen settings={DEFAULT_SETTINGS} onPractice={onPractice} />)
    await user.click(await screen.findByRole('button', { name: /ピカチュウ/ }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Practicar nombre' }))
    expect(onPractice).toHaveBeenCalledWith(
      expect.objectContaining({
        kana: expect.objectContaining({ id: 'ヒ' }),
        pokemon: expect.objectContaining({ id: 25 }),
        kanaQueue: expect.arrayContaining([expect.objectContaining({ id: 'ヒ' })]),
        practiceName: true,
      }),
    )
    const target = onPractice.mock.calls[0][0] as { kanaQueue: { id: string }[] }
    expect(target.kanaQueue.map((k) => k.id)).toEqual(['ヒ', 'カ', 'チ', 'ユ', 'ウ'])
  })

  it('destaca Pokémon a un kana de capturarse y al pulsarlos practica el kana que falta', async () => {
    const user = userEvent.setup()
    const onPractice = vi.fn()
    await saveProgress({
      'ひ': mastered('ひ'), 'か': mastered('か'), 'ち': mastered('ち'), 'ゆ': mastered('ゆ'), 'つ': mastered('つ'),
    })
    render(<PokedexScreen settings={DEFAULT_SETTINGS} onPractice={onPractice} />)
    expect(await screen.findByText('1 / 151')).toBeInTheDocument()
    const badges = screen.getAllByText('1 kana restante')
    expect(badges.length).toBeGreaterThan(0)
    for (const badge of badges) {
      const card = badge.closest('button') as HTMLButtonElement
      expect(card.disabled).toBe(false)
      await user.click(card)
    }
    const targets = onPractice.mock.calls.map(([t]) => `${(t as { pokemon: { id: number } }).pokemon.id}:${(t as { kana: { id: string } }).kana.id}`)
    expect(targets).toContain('25:ウ')
  })

  it('sin progreso, los Pokémon lejanos se muestran como silueta ??? y solo los capturables están activos', async () => {
    render(<PokedexScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect(await screen.findByText('0 / 151')).toBeInTheDocument()
    expect(screen.getAllByText('???')).toHaveLength(151)
    const cards = screen.getAllByRole('button', { name: /Pokémon sin capturar/ })
    expect(cards).toHaveLength(151)
    const enabled = cards.filter((c) => !(c as HTMLButtonElement).disabled)
    expect(enabled.length).toBeGreaterThan(0)
    expect(enabled.length).toBeLessThan(151)
    expect(screen.getAllByText('1 kana restante')).toHaveLength(enabled.length)
  })

  it('la ficha oculta el romaji japonés si el ajuste está desactivado', async () => {
    const user = userEvent.setup()
    await saveProgress({
      'ひ': mastered('ひ'), 'か': mastered('か'), 'ち': mastered('ち'), 'ゆ': mastered('ゆ'), 'う': mastered('う'),
    })
    render(<PokedexScreen settings={{ ...DEFAULT_SETTINGS, romaji: false }} onPractice={() => {}} />)
    await user.click(await screen.findByRole('button', { name: /ピカチュウ/ }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.queryByText('pikachuu')).not.toBeInTheDocument()
    expect(screen.getByText('Pikachu', { selector: 'p' })).toBeInTheDocument()
  })
})
