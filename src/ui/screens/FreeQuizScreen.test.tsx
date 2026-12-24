import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FreeQuizScreen } from './FreeQuizScreen'
import { saveProgress } from '../../state/db'
import { DEFAULT_SETTINGS } from '../../state/settings'
import type { KanaProgress } from '../../state/progress'

const mastered = (kanaId: string): KanaProgress => ({
  kanaId,
  status: 'mastered',
  bestScore: 90,
  freeAttempts: 3,
  guidedAttempts: 0,
  lastPracticed: 1,
})

const PIKACHU = ['ヒ', 'カ', 'チ', 'ユ', 'ウ']

async function seedPikachu(extra: string[] = []) {
  const stored: Record<string, KanaProgress> = {}
  for (const k of [...PIKACHU, ...extra]) stored[k] = mastered(k)
  await saveProgress(stored)
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FreeQuizScreen', () => {
  it('sin capturas muestra un estado vacío', async () => {
    render(<FreeQuizScreen settings={DEFAULT_SETTINGS} />)
    expect(await screen.findByText(/Aún no has capturado/)).toBeInTheDocument()
  })

  it('muestra un Pokémon capturado y 4 nombres parecidos con uno correcto', async () => {
    await seedPikachu()
    render(<FreeQuizScreen settings={DEFAULT_SETTINGS} />)
    expect(await screen.findByText('Pikachu')).toBeInTheDocument()
    const options = screen.getAllByRole('button').map((b) => b.textContent ?? '')
    expect(options).toHaveLength(4)
    expect(new Set(options).size).toBe(4)
    expect(options).toContain('ピカチュウ')
    expect(options.every((o) => o.length === 5)).toBe(true)
  })

  it('acierta al pulsar el nombre correcto', async () => {
    const user = userEvent.setup()
    await seedPikachu()
    render(<FreeQuizScreen settings={DEFAULT_SETTINGS} />)
    await user.click(await screen.findByRole('button', { name: 'ピカチュウ' }))
    expect(await screen.findByText('¡Correcto! 🎉')).toBeInTheDocument()
    expect(screen.getByText('Aciertos: 1')).toBeInTheDocument()
  })

  it('si falla muestra el nombre correcto con su romaji', async () => {
    const user = userEvent.setup()
    await seedPikachu()
    render(<FreeQuizScreen settings={DEFAULT_SETTINGS} />)
    await screen.findByText('Pikachu')
    const wrong = screen.getAllByRole('button').find((b) => b.textContent !== 'ピカチュウ')!
    await user.click(wrong)
    expect(await screen.findByText('Era ピカチュウ (pikachuu)')).toBeInTheDocument()
    expect(screen.getByText('Aciertos: 0')).toBeInTheDocument()
  })

  it('respeta el silabario hiragana', async () => {
    await seedPikachu()
    render(<FreeQuizScreen settings={{ ...DEFAULT_SETTINGS, script: 'hiragana' }} />)
    expect(await screen.findByRole('button', { name: 'ぴかちゅう' })).toBeInTheDocument()
  })

  it('recorre los Pokémon capturados en orden aleatorio sin repetir el anterior', async () => {
    const user = userEvent.setup()
    await seedPikachu(['ト'])
    render(<FreeQuizScreen settings={DEFAULT_SETTINGS} />)
    await screen.findByText(/Pikachu|Doduo/)
    const jpName: Record<string, string> = { Pikachu: 'ピカチュウ', Doduo: 'ドードー' }
    const seen: string[] = []
    for (let r = 1; r <= 6; r++) {
      expect(screen.getByText(`Ronda ${r}`)).toBeInTheDocument()
      const name = document.querySelector('.quiz-pokemon .lesson-pokemon-name')?.textContent ?? ''
      if (seen.length > 0) expect(name).not.toBe(seen[seen.length - 1])
      seen.push(name)
      await user.click(screen.getByRole('button', { name: jpName[name] }))
      await user.click(await screen.findByRole('button', { name: 'Siguiente →' }))
    }
    expect(new Set(seen)).toEqual(new Set(['Pikachu', 'Doduo']))
    expect(screen.getByText('Ronda 7')).toBeInTheDocument()
    expect(screen.getByText('Aciertos: 6')).toBeInTheDocument()
  })
})
