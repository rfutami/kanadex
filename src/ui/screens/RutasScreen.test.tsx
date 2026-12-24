import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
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

const scored = (kanaId: string, bestScore: number): KanaProgress => ({
  kanaId,
  status: 'learning',
  bestScore,
  freeAttempts: 0,
  guidedAttempts: 0,
  lastPracticed: Date.now(),
})

function cardOf(title: string): HTMLElement {
  const card = screen.getByText(title).closest('.route-card')
  if (!card) throw new Error(`No se encontró la tarjeta de ${title}`)
  return card as HTMLElement
}

beforeEach(() => {
  localStorage.clear()
})

describe('RutasScreen', () => {
  it('por defecto muestra las 10 rutas en katakana con la primera activa y sus recompensas', async () => {
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect(await screen.findByText('Ruta 1 — ア イ ウ エ オ')).toBeInTheDocument()
    expect(screen.getAllByText(/^Ruta \d+ — /)).toHaveLength(10)
    expect(screen.getByText('En curso')).toBeInTheDocument()
    expect(screen.getAllByText(/フシギソウ/).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Katakana' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('Empezar ruta practica el primer kana pendiente con un Pokémon que lo contiene', async () => {
    const user = userEvent.setup()
    const onPractice = vi.fn()
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={onPractice} />)
    await user.click(await screen.findByRole('button', { name: 'Empezar ruta' }))
    expect(onPractice).toHaveBeenCalledWith(
      expect.objectContaining({
        kana: expect.objectContaining({ id: 'ア' }),
        pokemon: expect.objectContaining({ id: 15 }),
        kanaQueue: expect.arrayContaining([expect.objectContaining({ id: 'ア' })]),
        kanaGroup: expect.arrayContaining([expect.objectContaining({ id: 'ア' })]),
      }),
    )
    const target = onPractice.mock.calls[0][0] as { kanaQueue?: { id: string }[]; kanaGroup?: { id: string }[] }
    expect(target.kanaQueue?.map((k) => k.id)).toEqual(['ア', 'イ', 'ウ', 'エ', 'オ'])
    expect(target.kanaGroup?.map((k) => k.id)).toEqual(['ア', 'イ', 'ウ', 'エ', 'オ'])
  })

  it('salta los kana ya dominados en la ruta activa', async () => {
    const user = userEvent.setup()
    const onPractice = vi.fn()
    await saveProgress({ 'ア': mastered('ア'), 'イ': mastered('イ') })
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={onPractice} />)
    await waitFor(() => {
      expect(document.querySelectorAll('.chip-mastered')).toHaveLength(2)
    })
    await user.click(screen.getByRole('button', { name: 'Empezar ruta' }))
    expect(onPractice).toHaveBeenCalledWith(
      expect.objectContaining({ kana: expect.objectContaining({ id: 'ウ' }) }),
    )
    const target = onPractice.mock.calls[0][0] as { kanaQueue?: { id: string }[] }
    expect(target.kanaQueue?.map((k) => k.id)).toEqual(['ウ', 'エ', 'オ'])
  })

  it('marca como hecha una ruta completada y activa la siguiente', async () => {
    const stored: Record<string, KanaProgress> = {}
    for (const c of ['ア', 'イ', 'ウ', 'エ', 'オ']) stored[c] = mastered(c)
    await saveProgress(stored)
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect((await screen.findAllByText('✓ hecha')).length).toBeGreaterThan(0)
    expect(screen.getByText('En curso')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Empezar ruta' })).toHaveLength(1)
  })

  it('con todo el silabario dominado todas las rutas están hechas', async () => {
    const stored: Record<string, KanaProgress> = {}
    for (const c of allKanaChars('katakana')) stored[c] = mastered(c)
    await saveProgress(stored)
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect(await screen.findAllByText('✓ hecha')).toHaveLength(10)
    expect(screen.queryByText('En curso')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Empezar ruta' })).not.toBeInTheDocument()
  })

  it('muestra la puntuación media debajo del título de cada ruta', async () => {
    await saveProgress({ 'ア': scored('ア', 90), 'イ': scored('イ', 60) })
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    const card = cardOf('Ruta 1 — ア イ ウ エ オ')
    expect(await within(card).findByText('Puntuación: 30/100')).toBeInTheDocument()
    expect(screen.getAllByText('Puntuación: 0/100')).toHaveLength(9)
  })

  it('la ruta activa permite empezar solo pendientes o repetir todos los kana', async () => {
    const user = userEvent.setup()
    const onPractice = vi.fn()
    await saveProgress({ 'ア': mastered('ア'), 'イ': mastered('イ') })
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={onPractice} />)
    const card = cardOf('Ruta 1 — ア イ ウ エ オ')
    expect(await within(card).findByText('Puntuación: 36/100')).toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: 'Repetir ruta' }))
    const repeated = onPractice.mock.calls[0][0] as { kanaQueue?: { id: string }[] }
    expect(repeated.kanaQueue?.map((k) => k.id)).toEqual(['ア', 'イ', 'ウ', 'エ', 'オ'])

    await user.click(within(card).getByRole('button', { name: 'Empezar ruta' }))
    const started = onPractice.mock.calls[1][0] as { kanaQueue?: { id: string }[] }
    expect(started.kanaQueue?.map((k) => k.id)).toEqual(['ウ', 'エ', 'オ'])
  })

  it('las rutas hechas se pueden repetir con todos sus kana', async () => {
    const user = userEvent.setup()
    const onPractice = vi.fn()
    const stored: Record<string, KanaProgress> = {}
    for (const c of ['ア', 'イ', 'ウ', 'エ', 'オ']) stored[c] = mastered(c)
    await saveProgress(stored)
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={onPractice} />)
    const card = cardOf('Ruta 1 — ア イ ウ エ オ')
    expect(await within(card).findByText('✓ hecha')).toBeInTheDocument()
    expect(within(card).getByText('Puntuación: 90/100')).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: 'Empezar ruta' })).not.toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: 'Repetir ruta' }))
    expect(onPractice).toHaveBeenCalledWith(
      expect.objectContaining({
        kana: expect.objectContaining({ id: 'ア' }),
        pokemon: expect.objectContaining({ id: 15 }),
      }),
    )
    const target = onPractice.mock.calls[0][0] as {
      kanaQueue?: { id: string }[]
      kanaGroup?: { id: string }[]
    }
    expect(target.kanaQueue?.map((k) => k.id)).toEqual(['ア', 'イ', 'ウ', 'エ', 'オ'])
    expect(target.kanaGroup?.map((k) => k.id)).toEqual(['ア', 'イ', 'ウ', 'エ', 'オ'])
  })

  it('las rutas bloqueadas no tienen botones', async () => {
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    await screen.findByText('Ruta 2 — カ キ ク ケ コ')
    const card = cardOf('Ruta 2 — カ キ ク ケ コ')
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
    expect(within(card).getByText('Puntuación: 0/100')).toBeInTheDocument()
  })

  it('muestra hiragana si el ajuste lo indica y permite cambiar de silabario desde la cabecera', async () => {
    const user = userEvent.setup()
    const onScriptChange = vi.fn()
    render(
      <RutasScreen
        settings={{ ...DEFAULT_SETTINGS, script: 'hiragana' }}
        onPractice={() => {}}
        onScriptChange={onScriptChange}
      />,
    )
    expect(await screen.findByText('Ruta 1 — あ い う え お')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hiragana' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Katakana' }))
    expect(onScriptChange).toHaveBeenCalledWith('katakana')
  })
})
