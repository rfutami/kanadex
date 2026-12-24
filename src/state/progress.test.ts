import { describe, it, expect } from 'vitest'
import { recordAttempt, isMastered, masteredKanaIds, routeScore } from './progress'
import type { KanaProgress } from './progress'

const base: KanaProgress = {
  kanaId: 'あ',
  status: 'learning',
  bestScore: 0,
  freeAttempts: 0,
  guidedAttempts: 0,
  lastPracticed: 0,
}

describe('recordAttempt', () => {
  it('crea entrada nueva con estado learning', () => {
    const p = recordAttempt(undefined, 'あ', 90, 'free', 1000)
    expect(p.status).toBe('learning')
    expect(p.bestScore).toBe(90)
    expect(p.lastPracticed).toBe(1000)
  })

  it('solo cuenta intentos libres con nota >= 80', () => {
    let p = recordAttempt(undefined, 'あ', 85, 'free', 1)
    p = recordAttempt(p, 'あ', 70, 'free', 2)
    expect(p.freeAttempts).toBe(1)
    expect(isMastered(p)).toBe(false)
  })

  it('se domina con 3 libres >= 80', () => {
    let p = base
    for (let i = 0; i < 3; i++) p = recordAttempt(p, 'あ', 82, 'free', i)
    expect(p.freeAttempts).toBe(3)
    expect(isMastered(p)).toBe(true)
    expect(p.status).toBe('mastered')
  })

  it('se domina con 5 guiados >= 80', () => {
    let p = base
    for (let i = 0; i < 5; i++) p = recordAttempt(p, 'あ', 80, 'guided', i)
    expect(isMastered(p)).toBe(true)
  })

  it('mantiene bestScore máximo', () => {
    let p = recordAttempt(undefined, 'あ', 70, 'free', 1)
    p = recordAttempt(p, 'あ', 95, 'free', 2)
    p = recordAttempt(p, 'あ', 80, 'free', 3)
    expect(p.bestScore).toBe(95)
  })

  it('nota 79 no cuenta y nota 80 exacta sí cuenta', () => {
    let p = recordAttempt(undefined, 'あ', 79, 'free', 1)
    expect(p.freeAttempts).toBe(0)
    p = recordAttempt(p, 'あ', 80, 'free', 2)
    expect(p.freeAttempts).toBe(1)
  })
})

describe('routeScore', () => {
  const row: ReadonlyArray<readonly [string, string]> = [['あ', 'a'], ['い', 'i'], ['う', 'u']]

  it('promedia las mejores notas y cuenta como 0 los kana sin intentos', () => {
    const progress = {
      'あ': { ...base, kanaId: 'あ', bestScore: 90 },
      'い': { ...base, kanaId: 'い', bestScore: 60 },
    }
    expect(routeScore(row, progress)).toBe(50)
  })

  it('redondea la media', () => {
    const progress = {
      'あ': { ...base, kanaId: 'あ', bestScore: 80 },
      'い': { ...base, kanaId: 'い', bestScore: 80 },
      'う': { ...base, kanaId: 'う', bestScore: 70 },
    }
    expect(routeScore(row, progress)).toBe(77)
  })

  it('devuelve 0 si no hay intentos', () => {
    expect(routeScore(row, {})).toBe(0)
  })
})

describe('masteredKanaIds', () => {
  it('devuelve ids maestros canonizados a katakana', () => {
    const progress = {
      'あ': { ...base, kanaId: 'あ', status: 'mastered' as const, freeAttempts: 3 },
      'い': { ...base, kanaId: 'い', status: 'learning' as const },
      'カ': { ...base, kanaId: 'カ', status: 'mastered' as const, freeAttempts: 3 },
    }
    expect(masteredKanaIds(progress)).toEqual(new Set(['ア', 'カ']))
  })
})
