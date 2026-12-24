import { describe, it, expect, vi, afterEach } from 'vitest'
import { similarNames } from './nameVariants'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('similarNames', () => {
  it('genera 3 variantes parecidas distintas de la original', () => {
    const variants = similarNames('ピカチュウ', 3)
    expect(variants).toHaveLength(3)
    expect(new Set(variants).size).toBe(3)
    expect(variants).not.toContain('ピカチュウ')
    expect(variants.every((v) => [...v].length === 5)).toBe(true)
  })

  it('cada variante difiere en un solo carácter del original', () => {
    const original = [...'フシギダネ']
    for (const v of similarNames('フシギダネ', 3)) {
      const diff = [...v].filter((c, i) => c !== original[i]).length
      expect(diff).toBe(1)
    }
  })

  it('usa nombres de respaldo si no hay suficientes variantes', () => {
    const variants = similarNames('ー', 3, ['ア', 'イ', 'ウ', 'エ'])
    expect(variants).toHaveLength(3)
    expect(variants).not.toContain('ー')
    expect(variants.every((v) => ['ア', 'イ', 'ウ', 'エ'].includes(v))).toBe(true)
  })

  it('nunca duplica ni devuelve el nombre correcto', () => {
    const variants = similarNames('ピカチュウ', 5, ['ピカチュウ', 'フシギダネ'])
    expect(new Set(variants).size).toBe(variants.length)
    expect(variants).not.toContain('ピカチュウ')
  })
})
