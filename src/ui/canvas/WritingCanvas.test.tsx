import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WritingCanvas } from './WritingCanvas'
import type { KanaData } from '../../engine/types'

const kana: KanaData = {
  id: 'あ',
  script: 'hiragana',
  strokes: [{ number: 1, points: [{ x: 0.2, y: 0.8 }, { x: 0.5, y: 0.2 }, { x: 0.8, y: 0.6 }] }],
}

describe('WritingCanvas', () => {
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
})
