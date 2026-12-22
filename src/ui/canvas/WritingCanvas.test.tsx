import { describe, it, expect, vi, beforeAll } from 'vitest'
import { createRef } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WritingCanvas } from './WritingCanvas'
import type { WritingCanvasHandle } from './WritingCanvas'
import type { KanaData } from '../../engine/types'

const kana: KanaData = {
  id: 'あ',
  script: 'hiragana',
  strokes: [{ number: 1, points: [{ x: 0.2, y: 0.8 }, { x: 0.5, y: 0.2 }, { x: 0.8, y: 0.6 }] }],
}

const RECT = {
  left: 0, top: 0, width: 300, height: 300, right: 300, bottom: 300, x: 0, y: 0,
  toJSON: () => ({}),
} as DOMRect

function stubRect(canvas: HTMLElement) {
  canvas.getBoundingClientRect = () => RECT
}

describe('WritingCanvas', () => {
  const ctx = {
    setTransform: vi.fn(), clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(),
    stroke: vi.fn(), fillText: vi.fn(),
  }

  beforeAll(() => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext
  })

  it('renderiza el lienzo con rol accesible', () => {
    render(<WritingCanvas kana={kana} mode="guided" showStrokeOrder />)
    expect(screen.getByRole('img', { name: /lienzo/i })).toBeInTheDocument()
  })

  it('acepta interacción de puntero sin lanzar errores', async () => {
    const user = userEvent.setup()
    render(<WritingCanvas kana={kana} mode="guided" showStrokeOrder />)
    const canvas = screen.getByRole('img', { name: /lienzo/i })
    await user.click(canvas)
    expect(canvas).toBeInTheDocument()
  })

  it('convierte pointer events a coordenadas 0..300 y emite trazos', () => {
    const onStrokesChange = vi.fn()
    const ref = createRef<WritingCanvasHandle>()
    render(<WritingCanvas ref={ref} kana={kana} mode="guided" showStrokeOrder onStrokesChange={onStrokesChange} />)
    const canvas = screen.getByRole('img', { name: /lienzo/i })
    stubRect(canvas)
    fireEvent.pointerDown(canvas, { pointerId: 1, pointerType: 'touch', clientX: 30, clientY: 60 })
    fireEvent.pointerMove(canvas, { pointerId: 1, pointerType: 'touch', clientX: 150, clientY: 150 })
    fireEvent.pointerUp(canvas, { pointerId: 1, pointerType: 'touch', clientX: 150, clientY: 150 })
    expect(onStrokesChange).toHaveBeenCalledTimes(1)
    const strokes = ref.current?.getStrokes() ?? []
    expect(strokes).toHaveLength(1)
    expect(strokes[0][0]).toEqual({ x: 30, y: 60 })
    expect(strokes[0][1]).toEqual({ x: 150, y: 150 })
    expect(ctx.lineTo).toHaveBeenCalled()
  })

  it('ignora punteros secundarios mientras se dibuja', () => {
    const onStrokesChange = vi.fn()
    const ref = createRef<WritingCanvasHandle>()
    render(<WritingCanvas ref={ref} kana={kana} mode="guided" showStrokeOrder onStrokesChange={onStrokesChange} />)
    const canvas = screen.getByRole('img', { name: /lienzo/i })
    stubRect(canvas)
    fireEvent.pointerDown(canvas, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 10 })
    fireEvent.pointerDown(canvas, { pointerId: 2, pointerType: 'touch', clientX: 200, clientY: 200 })
    fireEvent.pointerMove(canvas, { pointerId: 2, pointerType: 'touch', clientX: 250, clientY: 250 })
    fireEvent.pointerUp(canvas, { pointerId: 2, pointerType: 'touch', clientX: 250, clientY: 250 })
    fireEvent.pointerMove(canvas, { pointerId: 1, pointerType: 'touch', clientX: 60, clientY: 60 })
    fireEvent.pointerUp(canvas, { pointerId: 1, pointerType: 'touch', clientX: 60, clientY: 60 })
    expect(onStrokesChange).toHaveBeenCalledTimes(1)
    const strokes = ref.current?.getStrokes() ?? []
    expect(strokes[0]).toEqual([{ x: 10, y: 10 }, { x: 60, y: 60 }])
  })

  it('pointercancel descarta el trazo en curso', () => {
    const onStrokesChange = vi.fn()
    const ref = createRef<WritingCanvasHandle>()
    render(<WritingCanvas ref={ref} kana={kana} mode="guided" showStrokeOrder onStrokesChange={onStrokesChange} />)
    const canvas = screen.getByRole('img', { name: /lienzo/i })
    stubRect(canvas)
    fireEvent.pointerDown(canvas, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 10 })
    fireEvent.pointerMove(canvas, { pointerId: 1, pointerType: 'touch', clientX: 80, clientY: 80 })
    fireEvent.pointerCancel(canvas, { pointerId: 1, pointerType: 'touch' })
    expect(onStrokesChange).not.toHaveBeenCalled()
    expect(ref.current?.getStrokes()).toEqual([])
  })
})
