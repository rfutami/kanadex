import { describe, expect, it } from 'vitest'
import { pointsOnCurve, resample, validateKana } from './build-kana-data.mjs'

const makePoints = () => Array.from({ length: 60 }, (_, i) => [i / 59, i / 59])

function makeKana(overrides = {}) {
  return {
    id: 'あ',
    script: 'hiragana',
    strokes: [{ number: 1, points: makePoints() }],
    ...overrides,
  }
}

describe('resample', () => {
  it('resamples a straight line into N equidistant points', () => {
    const points = resample([[0, 0], [10, 0]], 5)
    expect(points).toHaveLength(5)
    expect(points[0]).toEqual([0, 0])
    expect(points[4]).toEqual([10, 0])
    for (let i = 0; i < points.length; i++) {
      expect(points[i][0]).toBeCloseTo(i * 2.5, 10)
      expect(points[i][1]).toBeCloseTo(0, 10)
    }
  })
})

describe('pointsOnCurve', () => {
  it('parses absolute M and relative cubic c commands', () => {
    const points = pointsOnCurve('M10 20 c10 0 20 0 30 0')
    expect(points.length).toBeGreaterThanOrEqual(2)
    expect(points[0]).toEqual([10, 20])
    expect(points[points.length - 1]).toEqual([40, 20])
    expect(points.every((p) => p.every(Number.isFinite))).toBe(true)
  })

  it('parses relative quadratic q and absolute quadratic Q commands', () => {
    for (const d of ['M0 0 q5 10 10 0', 'M0 0 Q5 10 10 0']) {
      const points = pointsOnCurve(d)
      expect(points[0]).toEqual([0, 0])
      expect(points[points.length - 1]).toEqual([10, 0])
      expect(points.every((p) => p.every(Number.isFinite))).toBe(true)
      expect(Math.max(...points.map((p) => p[1]))).toBeGreaterThan(4.5)
    }
  })

  it('parses L and l line commands', () => {
    const points = pointsOnCurve('M0 0 L10 0 l0 10')
    expect(points[0]).toEqual([0, 0])
    expect(points.some(([x, y]) => x === 10 && y === 0)).toBe(true)
    expect(points[points.length - 1]).toEqual([10, 10])
  })

  it('closes the subpath back to its start with Z', () => {
    const points = pointsOnCurve('M0 0 L10 0 l0 10 Z')
    expect(points[points.length - 1]).toEqual([0, 0])
  })

  it('throws on malformed path data', () => {
    expect(() => pointsOnCurve('M0 0 L10')).toThrow()
    expect(() => pointsOnCurve('M0 0 L10 20$')).toThrow()
    expect(() => pointsOnCurve('M0 0 L1e 2')).toThrow()
    expect(() => pointsOnCurve('M0 0 Lfoo 2')).toThrow()
  })

  it('throws on multiple M subpaths', () => {
    expect(() => pointsOnCurve('M0 0 L10 0 M20 20 L30 20')).toThrow(/subpath|Múltiples/i)
  })
})

describe('validateKana', () => {
  it('accepts a valid kana object', () => {
    const kana = [makeKana()]
    expect(validateKana(kana)).toBe(kana)
  })

  it('rejects NaN and null coordinates', () => {
    const withNaN = makePoints()
    withNaN[0] = [Number.NaN, 0]
    expect(() => validateKana([makeKana({ strokes: [{ number: 1, points: withNaN }] })])).toThrow()

    const withNull = makePoints()
    withNull[0] = [0, null]
    expect(() => validateKana([makeKana({ strokes: [{ number: 1, points: withNull }] })])).toThrow()
  })

  it('rejects a stroke with the wrong point count', () => {
    expect(() => validateKana([makeKana({
      strokes: [{ number: 1, points: makePoints().slice(0, 59) }],
    })])).toThrow(/60|puntos/i)
  })

  it('rejects out-of-range coordinates', () => {
    const negative = makePoints()
    negative[0] = [-0.01, 0]
    expect(() => validateKana([makeKana({ strokes: [{ number: 1, points: negative }] })])).toThrow()

    const aboveOne = makePoints()
    aboveOne[0] = [1.01, 0]
    expect(() => validateKana([makeKana({ strokes: [{ number: 1, points: aboveOne }] })])).toThrow()
  })

  it('rejects duplicate stroke numbers', () => {
    expect(() => validateKana([makeKana({
      strokes: [
        { number: 1, points: makePoints() },
        { number: 1, points: makePoints() },
      ],
    })])).toThrow(/duplicado/i)
  })

  it('rejects non-contiguous stroke numbers', () => {
    expect(() => validateKana([makeKana({
      strokes: [
        { number: 1, points: makePoints() },
        { number: 3, points: makePoints() },
      ],
    })])).toThrow(/contiguos/i)
  })
})
