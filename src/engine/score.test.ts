import { describe, it, expect } from 'vitest'
import { CALIBRATION } from './calibration'
import { scoreKana } from './score'
import { checkStrokeCount, checkBrokenStroke, orderComponent } from './rules'
import type { KanaData, Stroke } from './types'

const kana: KanaData = {
  id: 'あ',
  script: 'hiragana',
  strokes: [
    {
      number: 1,
      points: [
        { x: 0.1, y: 0.8 }, { x: 0.2, y: 0.5 }, { x: 0.3, y: 0.3 }, { x: 0.5, y: 0.2 }, { x: 0.7, y: 0.3 }, { x: 0.9, y: 0.6 },
      ],
    },
    {
      number: 2,
      points: [{ x: 0.2, y: 0.1 }, { x: 0.5, y: 0.5 }, { x: 0.9, y: 0.9 }],
    },
  ],
}

const perfect: Stroke[] = [kana.strokes[0].points, kana.strokes[1].points]

describe('scoreKana', () => {
  it('escritura perfecta puntúa 100 sin errores', () => {
    const res = scoreKana(perfect, kana)
    expect(res.score).toBe(100)
    expect(res.errors).toEqual([])
  })

  it('número de trazos incorrecto genera error y penaliza', () => {
    const res = scoreKana([perfect[0]], kana)
    expect(res.errors.some((e) => e.type === 'stroke-count')).toBe(true)
    expect(res.score).toBeLessThan(CALIBRATION.MASTERY_SCORE)
  })

  it('dibujar un solo trazo de dos puntúa menos que dibujar dos perfectos', () => {
    const one = scoreKana([perfect[0]], kana).score
    const two = scoreKana(perfect, kana).score
    expect(one).toBeLessThan(two)
    expect(one).toBeLessThan(CALIBRATION.MASTERY_SCORE)
  })

  it('orden invertido genera error de orden y no permite dominar', () => {
    const res = scoreKana([perfect[1], perfect[0]], kana)
    expect(res.errors.some((e) => e.type === 'order')).toBe(true)
    expect(res.score).toBeLessThan(CALIBRATION.MASTERY_SCORE)
    const child = scoreKana([perfect[1], perfect[0]], kana, { severity: 'child' })
    expect(child.score).toBeLessThan(CALIBRATION.MASTERY_SCORE)
  })

  it('trazos todos invertidos (dirección) no permiten dominar', () => {
    const reversed: Stroke[] = [
      [...kana.strokes[0].points].reverse(),
      [...kana.strokes[1].points].reverse(),
    ]
    const res = scoreKana(reversed, kana)
    expect(res.errors.some((e) => e.type === 'direction')).toBe(true)
    expect(res.score).toBeLessThan(CALIBRATION.MASTERY_SCORE)
  })

  it('un trazo extra genera error de trazo partido y baja la nota', () => {
    const extra: Stroke = [{ x: 0.05, y: 0.05 }, { x: 0.1, y: 0.1 }]
    const res = scoreKana([...perfect, extra], kana)
    expect(res.errors.some((e) => e.type === 'broken-stroke')).toBe(true)
    expect(res.errors.some((e) => e.type === 'stroke-count')).toBe(false)
    expect(res.score).toBeLessThan(CALIBRATION.MASTERY_SCORE)
  })

  it('sin trazos puntúa 0', () => {
    const res = scoreKana([], kana)
    expect(res.score).toBe(0)
    expect(res.errors.some((e) => e.type === 'stroke-count')).toBe(true)
  })

  it('modo niño puntúa igual o mejor que adulto', () => {
    const user: Stroke[] = [kana.strokes[0].points.map((p) => ({ x: p.x + 0.02, y: p.y })), kana.strokes[1].points]
    const adult = scoreKana(user, kana, { severity: 'adult' }).score
    const child = scoreKana(user, kana, { severity: 'child' }).score
    expect(child).toBeGreaterThanOrEqual(adult)
  })
})

describe('rules', () => {
  it('checkStrokeCount', () => {
    expect(checkStrokeCount(3, 2)?.type).toBe('stroke-count')
    expect(checkStrokeCount(2, 2)).toBeNull()
  })

  it('checkBrokenStroke detecta trazo partido', () => {
    expect(checkBrokenStroke(3, 2)?.type).toBe('broken-stroke')
    expect(checkBrokenStroke(1, 2)).toBeNull()
  })

  it('orderComponent mide fracción de trazos en orden', () => {
    expect(orderComponent([
      { index: 0, matchedRef: 0, orderOk: true, shape: 100, direction: 100, position: 100, overall: 100 },
      { index: 1, matchedRef: 1, orderOk: false, shape: 100, direction: 100, position: 100, overall: 100 },
    ])).toBe(50)
  })
})
