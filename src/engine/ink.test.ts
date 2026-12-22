import { describe, it, expect } from 'vitest'
import { resample, smooth, normalize, boundsOf } from './ink'
import type { Stroke } from './types'

describe('resample', () => {
  it('resamplea una línea recta a N puntos equidistantes', () => {
    const line: Stroke = [{ x: 0, y: 0 }, { x: 100, y: 0 }]
    const out = resample(line, 5)
    expect(out).toHaveLength(5)
    expect(out[0]).toEqual({ x: 0, y: 0 })
    expect(out[4]).toEqual({ x: 100, y: 0 })
    expect(out[2].x).toBeCloseTo(50, 5)
    expect(out.map((p) => p.y)).toEqual([0, 0, 0, 0, 0])
  })

  it('no explota con un solo punto', () => {
    const out = resample([{ x: 1, y: 2 }], 5)
    expect(out).toHaveLength(1)
  })
})

describe('smooth', () => {
  it('aplica media móvil con ventana', () => {
    const zig: Stroke = [
      { x: 0, y: 0 }, { x: 1, y: 10 }, { x: 2, y: 0 }, { x: 3, y: 10 }, { x: 4, y: 0 },
    ]
    const sm = smooth(zig, 3)
    expect(sm).toHaveLength(5)
    expect(sm[2].y).toBeCloseTo((10 + 0 + 10) / 3, 5)
    expect(sm[0].y).toBeCloseTo((0 + 10) / 2, 5)
  })
})

describe('normalize', () => {
  it('escala y centra los trazos en el lienzo objetivo', () => {
    const strokes: Stroke[] = [[{ x: 10, y: 10 }, { x: 30, y: 10 }]]
    const { strokes: [s] } = normalize(strokes, 100)
    const b = boundsOf([s])
    expect(b.minX).toBeCloseTo(0, 5)
    expect(b.maxX).toBeCloseTo(100, 5)
    expect((b.minY + b.maxY) / 2).toBeCloseTo(50, 5)
  })
})
