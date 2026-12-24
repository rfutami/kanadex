import { describe, it, expect, vi, afterEach } from 'vitest'
import { pickNextIndex } from './pickNextIndex'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('pickNextIndex', () => {
  it('nunca devuelve el índice anterior', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(pickNextIndex(3, 0)).toBe(1)
    expect(pickNextIndex(3, 1)).toBe(0)
    expect(pickNextIndex(3, 2)).toBe(0)
    vi.spyOn(Math, 'random').mockReturnValue(0.999999)
    expect(pickNextIndex(3, 0)).toBe(2)
    expect(pickNextIndex(3, 1)).toBe(2)
    expect(pickNextIndex(3, 2)).toBe(1)
  })

  it('con un solo elemento devuelve 0 y sin anterior elige aleatorio', () => {
    expect(pickNextIndex(1, 0)).toBe(0)
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    expect(pickNextIndex(4, null)).toBe(2)
  })
})
