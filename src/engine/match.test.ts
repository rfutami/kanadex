import { describe, it, expect } from 'vitest'
import { scoreShape, scoreDirection, scorePosition, analyzeStrokes, buildStrokeResult } from './match'
import type { KanaData, Stroke } from './types'

const curve: Stroke = [
  { x: 0.1, y: 0.8 }, { x: 0.2, y: 0.5 }, { x: 0.3, y: 0.3 }, { x: 0.5, y: 0.2 }, { x: 0.7, y: 0.3 }, { x: 0.9, y: 0.6 },
]

const kana: KanaData = {
  id: 'あ',
  script: 'hiragana',
  strokes: [
    { number: 1, points: curve },
    { number: 2, points: [{ x: 0.2, y: 0.1 }, { x: 0.5, y: 0.5 }, { x: 0.9, y: 0.9 }] },
  ],
}

describe('scoreShape', () => {
  it('trazo idéntico a la referencia puntúa 100', () => {
    expect(scoreShape(curve, curve)).toBeCloseTo(100, 5)
  })

  it('un trazo lejano puntúa bajo', () => {
    const far: Stroke = curve.map((p) => ({ x: p.x + 0.5, y: p.y + 0.5 }))
    expect(scoreShape(far, curve)).toBeLessThan(30)
  })
})

describe('scoreDirection', () => {
  it('misma dirección puntúa 100', () => {
    expect(scoreDirection(curve, curve)).toBeCloseTo(100, 5)
  })

  it('trazo invertido puntúa cerca de 0', () => {
    const reversed = [...curve].reverse()
    expect(scoreDirection(reversed, curve)).toBeLessThan(10)
  })

  it('un trazo de un punto devuelve 0 sin lanzar', () => {
    expect(scoreDirection([{ x: 0.5, y: 0.5 }], curve)).toBe(0)
  })
})

describe('scorePosition', () => {
  it('misma posición puntúa 100', () => {
    expect(scorePosition(curve, curve)).toBeCloseTo(100, 5)
  })

  it('muy desplazado puntúa bajo', () => {
    const shifted: Stroke = curve.map((p) => ({ x: p.x + 0.4, y: p.y + 0.4 }))
    expect(scorePosition(shifted, curve)).toBeLessThan(60)
  })
})

describe('analyzeStrokes', () => {
  it('asigna trazos en orden correcto', () => {
    const results = analyzeStrokes([kana.strokes[0].points, kana.strokes[1].points], kana)
    expect(results.map((r) => r.orderOk)).toEqual([true, true])
  })

  it('detecta orden invertido', () => {
    const results = analyzeStrokes([kana.strokes[1].points, kana.strokes[0].points], kana)
    expect(results.some((r) => !r.orderOk)).toBe(true)
  })
})

describe('buildStrokeResult', () => {
  it('aplica los pesos de calibración al overall', () => {
    const r = buildStrokeResult(0, 0, 80, 100, 50)
    expect(r.overall).toBeCloseTo(80 * 0.556 + 100 * 0.222 + 50 * 0.222, 5)
    expect(r.orderOk).toBe(true)
  })
})
