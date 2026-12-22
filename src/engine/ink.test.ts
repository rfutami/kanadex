import { describe, it, expect } from 'vitest'
import { resample, smooth, normalize, boundsOf, toUnitSpace } from './ink'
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

describe('resample (casos límite)', () => {
  it('n=0 devuelve vacío y n=1 devuelve un punto', () => {
    const line: Stroke = [{ x: 0, y: 0 }, { x: 100, y: 0 }]
    expect(resample(line, 0)).toEqual([])
    expect(resample(line, 1)).toEqual([{ x: 0, y: 0 }])
  })

  it('trazo de longitud cero devuelve n copias', () => {
    const dot: Stroke = [{ x: 5, y: 5 }, { x: 5, y: 5 }]
    const out = resample(dot, 4)
    expect(out).toHaveLength(4)
    expect(out.every((p) => p.x === 5 && p.y === 5)).toBe(true)
  })
})

describe('smooth (casos límite)', () => {
  it('devuelve copia sin cambios con ventana < 2 o trazo corto', () => {
    const zig: Stroke = [{ x: 0, y: 0 }, { x: 1, y: 10 }, { x: 2, y: 0 }]
    expect(smooth(zig, 0)).toEqual(zig)
    expect(smooth([{ x: 1, y: 2 }], 3)).toEqual([{ x: 1, y: 2 }])
    expect(smooth([], 3)).toEqual([])
  })
})

describe('boundsOf y normalize (casos límite)', () => {
  it('boundsOf vacío devuelve ceros', () => {
    expect(boundsOf([])).toEqual({ minX: 0, minY: 0, maxX: 0, maxY: 0 })
  })

  it('normalize vacío no produce NaN', () => {
    const res = normalize([], 100)
    expect(res.strokes).toEqual([])
    expect(Number.isFinite(res.scale)).toBe(true)
    expect(Number.isFinite(res.offset.x)).toBe(true)
  })

  it('normalize de un punto lo centra con escala 1', () => {
    const res = normalize([[{ x: 10, y: 20 }]], 100)
    expect(res.scale).toBe(1)
    expect(res.strokes[0][0]).toEqual({ x: 50, y: 50 })
  })

  it('normalize vertical mantiene el aspecto', () => {
    const { strokes: [s] } = normalize([[{ x: 10, y: 10 }, { x: 10, y: 30 }]], 100)
    const b = boundsOf([s])
    expect(b.minY).toBeCloseTo(0, 5)
    expect(b.maxY).toBeCloseTo(100, 5)
    expect((b.minX + b.maxX) / 2).toBeCloseTo(50, 5)
  })
})

describe('toUnitSpace', () => {
  it('convierte de espacio canvas a unitario (300 → 1)', () => {
    const out = toUnitSpace([[{ x: 0, y: 0 }, { x: 300, y: 300 }]])
    expect(out[0][0]).toEqual({ x: 0, y: 0 })
    expect(out[0][1]).toEqual({ x: 1, y: 1 })
  })

  it('aplica suavizado y respeta canvasSize', () => {
    const zig: Stroke = [{ x: 0, y: 0 }, { x: 150, y: 300 }, { x: 300, y: 0 }]
    const out = toUnitSpace([zig], 300)
    expect(out[0]).toHaveLength(3)
    expect(out[0][1].y).toBeCloseTo(1 / 3, 5)
    const small = toUnitSpace([[{ x: 0, y: 0 }, { x: 50, y: 50 }]], 100)
    expect(small[0][1]).toEqual({ x: 0.5, y: 0.5 })
  })
})
