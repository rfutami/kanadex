import { describe, it, expect, beforeEach, beforeAll, vi, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { KnowledgeQuiz } from './KnowledgeQuiz'
import { getKana } from '../../data/kana-data'
import { DEFAULT_SETTINGS } from '../../state/settings'
import type { KanaData } from '../../engine/types'

const group: KanaData[] = [getKana('ア')!, getKana('イ')!, getKana('ウ')!]

const RECT = {
  left: 0, top: 0, width: 300, height: 300, right: 300, bottom: 300, x: 0, y: 0,
  toJSON: () => ({}),
} as DOMRect

function getCanvas(): HTMLCanvasElement {
  const canvas = screen.getByRole('img', { name: /lienzo/i }) as HTMLCanvasElement
  canvas.getBoundingClientRect = () => RECT
  return canvas
}

function drawStroke(canvas: HTMLElement, points: { x: number; y: number }[]) {
  const [first, ...rest] = points
  fireEvent.pointerDown(canvas, { pointerId: 1, pointerType: 'touch', clientX: first.x * 300, clientY: first.y * 300 })
  for (const p of rest) {
    fireEvent.pointerMove(canvas, { pointerId: 1, pointerType: 'touch', clientX: p.x * 300, clientY: p.y * 300 })
  }
  const last = points[points.length - 1]
  fireEvent.pointerUp(canvas, { pointerId: 1, pointerType: 'touch', clientX: last.x * 300, clientY: last.y * 300 })
}

function drawKana(canvas: HTMLElement, kanaId: string) {
  const kana = getKana(kanaId)!
  kana.strokes.forEach((_, i) => drawStroke(canvas, kana.strokes[i].points))
}

function shownRomaji(): string {
  return document.querySelector('.quiz-romaji')?.textContent ?? ''
}

beforeEach(() => {
  localStorage.clear()
})

beforeAll(() => {
  const ctx = {
    setTransform: vi.fn(), clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(),
    stroke: vi.fn(), fillText: vi.fn(),
  }
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('KnowledgeQuiz', () => {
  it('muestra un romaji del grupo con el lienzo en blanco y avisa si no se dibuja', async () => {
    const user = userEvent.setup()
    render(<KnowledgeQuiz group={group} settings={DEFAULT_SETTINGS} onFinish={() => {}} />)
    expect(screen.getByText('Prueba de la ruta')).toBeInTheDocument()
    expect(screen.getByText('Pregunta 1/30')).toBeInTheDocument()
    expect(['a', 'i', 'u']).toContain(shownRomaji())
    expect(screen.queryByText('a', { selector: '.lesson-kana-char' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Comprobar' }))
    expect(await screen.findByText('Dibuja el kana en el lienzo')).toBeInTheDocument()
  })

  it('acierta al dibujar el kana correcto y pasa a otro romaji distinto', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const user = userEvent.setup()
    render(<KnowledgeQuiz group={group} settings={DEFAULT_SETTINGS} onFinish={() => {}} />)
    expect(shownRomaji()).toBe('a')
    const canvas = getCanvas()
    drawKana(canvas, 'ア')
    await user.click(screen.getByRole('button', { name: 'Comprobar' }))
    expect(await screen.findByText('¡Correcto! 🎉')).toBeInTheDocument()
    expect(screen.getByText('Aciertos: 1')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Siguiente →' }))
    expect(screen.getByText('Pregunta 2/30')).toBeInTheDocument()
    expect(shownRomaji()).toBe('i')
    expect(screen.queryByText('¡Correcto! 🎉')).not.toBeInTheDocument()
  })

  it('si falla muestra el kana correcto', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const user = userEvent.setup()
    render(<KnowledgeQuiz group={group} settings={DEFAULT_SETTINGS} onFinish={() => {}} />)
    const canvas = getCanvas()
    drawStroke(canvas, [{ x: 0.05, y: 0.05 }, { x: 0.1, y: 0.1 }])
    await user.click(screen.getByRole('button', { name: 'Comprobar' }))
    expect(await screen.findByText('Casi… era ア (a)')).toBeInTheDocument()
    expect(screen.getByText('Aciertos: 0')).toBeInTheDocument()
  })

  it('hace 30 preguntas sin repetir romaji consecutivo y termina con el resumen', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const user = userEvent.setup()
    const onFinish = vi.fn()
    render(<KnowledgeQuiz group={group} settings={DEFAULT_SETTINGS} onFinish={onFinish} />)
    const seen: string[] = []
    for (let q = 1; q <= 30; q++) {
      expect(screen.getByText(`Pregunta ${q}/30`)).toBeInTheDocument()
      const romaji = shownRomaji()
      if (seen.length > 0) expect(romaji).not.toBe(seen[seen.length - 1])
      seen.push(romaji)
      const canvas = getCanvas()
      drawStroke(canvas, [{ x: 0.05, y: 0.05 }, { x: 0.1, y: 0.1 }])
      await user.click(screen.getByRole('button', { name: 'Comprobar' }))
      await screen.findByText(/Casi… era/)
      await user.click(screen.getByRole('button', { name: q === 30 ? 'Ver resultado' : 'Siguiente →' }))
    }
    expect(await screen.findByText('¡Prueba terminada!')).toBeInTheDocument()
    expect(screen.getByText('0/30')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Volver a Rutas' }))
    expect(onFinish).toHaveBeenCalled()
  })
})
