import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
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
})
