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
    await user.click(screen.getByRole('button', { name: 'Practicar nombre' }))
    expect(onPractice).toHaveBeenCalledWith(
      expect.objectContaining({ kana: expect.objectContaining({ id: 'ヒ' }) }),
    )
  })
})
