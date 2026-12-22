import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RutasScreen } from './RutasScreen'
import { saveProgress } from '../../state/db'
import { DEFAULT_SETTINGS } from '../../state/settings'
import type { KanaProgress } from '../../state/progress'
import { allKanaChars } from '../../data/kana'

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

describe('RutasScreen', () => {
  it('muestra las 10 rutas con la primera activa y sus recompensas', async () => {
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect(await screen.findByText('Ruta 1 — あ い う え お')).toBeInTheDocument()
    expect(screen.getAllByText(/^Ruta \d+ — /)).toHaveLength(10)
    expect(screen.getByText('En curso')).toBeInTheDocument()
    expect(screen.getAllByText(/フシギソウ/).length).toBeGreaterThan(0)
  })

  it('Empezar ruta practica el primer kana pendiente con su Pokémon recompensa', async () => {
    const user = userEvent.setup()
    const onPractice = vi.fn()
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={onPractice} />)
    await user.click(await screen.findByRole('button', { name: 'Empezar ruta' }))
    expect(onPractice).toHaveBeenCalledWith({
      kana: expect.objectContaining({ id: 'あ' }),
      pokemon: expect.objectContaining({ id: 15 }),
    })
  })

  it('salta los kana ya dominados en la ruta activa', async () => {
    const user = userEvent.setup()
    const onPractice = vi.fn()
    await saveProgress({ 'あ': mastered('あ'), 'い': mastered('い') })
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={onPractice} />)
    await waitFor(() => {
      expect(document.querySelectorAll('.chip-mastered')).toHaveLength(2)
    })
    await user.click(screen.getByRole('button', { name: 'Empezar ruta' }))
    expect(onPractice).toHaveBeenCalledWith(
      expect.objectContaining({ kana: expect.objectContaining({ id: 'う' }) }),
    )
  })

  it('marca como hecha una ruta completada y activa la siguiente', async () => {
    const stored: Record<string, KanaProgress> = {}
    for (const c of ['あ', 'い', 'う', 'え', 'お']) stored[c] = mastered(c)
    await saveProgress(stored)
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect((await screen.findAllByText('✓ hecha')).length).toBeGreaterThan(0)
    expect(screen.getByText('En curso')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Empezar ruta' })).toHaveLength(1)
  })

  it('con todo el silabario dominado todas las rutas están hechas', async () => {
    const stored: Record<string, KanaProgress> = {}
    for (const c of allKanaChars('hiragana')) stored[c] = mastered(c)
    await saveProgress(stored)
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect(await screen.findAllByText('✓ hecha')).toHaveLength(10)
    expect(screen.queryByText('En curso')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Empezar ruta' })).not.toBeInTheDocument()
  })

  it('en katakana muestra las rutas y chips en katakana', async () => {
    render(<RutasScreen settings={{ ...DEFAULT_SETTINGS, script: 'katakana' }} onPractice={() => {}} />)
    expect(await screen.findByText('Rutas · Katakana')).toBeInTheDocument()
    expect(screen.getByText('Ruta 1 — ア イ ウ エ オ')).toBeInTheDocument()
  })
})
