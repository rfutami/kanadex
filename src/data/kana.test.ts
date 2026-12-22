import { describe, it, expect } from 'vitest'
import { rowsFor, romajiOf, normalizeNameToBaseKana, allKanaChars, toKatakana, toHiragana } from './kana'

describe('rowsFor', () => {
  it('hiragana tiene 10 filas y 46 kana', () => {
    const rows = rowsFor('hiragana')
    expect(rows).toHaveLength(10)
    expect(rows.flat().map(([c]) => c)).toHaveLength(46)
    expect(rows[0].map(([c]) => c)).toEqual(['あ', 'い', 'う', 'え', 'お'])
  })

  it('katakana tiene 46 kana', () => {
    expect(rowsFor('katakana').flat().map(([c]) => c)).toHaveLength(46)
  })
})

describe('romajiOf', () => {
  it('resuelve romaji para ambos silabarios', () => {
    expect(romajiOf('あ')).toBe('a')
    expect(romajiOf('ん')).toBe('n')
    expect(romajiOf('カ')).toBe('ka')
    expect(romajiOf('シ')).toBe('shi')
  })
})

describe('normalizeNameToBaseKana', () => {
  it('convierte dakuten y handakuten a kana base', () => {
    expect(normalizeNameToBaseKana('ピカチュウ')).toEqual(['ヒ', 'カ', 'チ', 'ユ', 'ウ'])
  })

  it('convierte kana pequeño a su kana base', () => {
    expect(normalizeNameToBaseKana('キャタピー')).toEqual(['キ', 'ヤ', 'タ', 'ヒ'])
  })

  it('ignora caracteres no-kana como ー y ・', () => {
    expect(normalizeNameToBaseKana('バリヤード')).toEqual(['ハ', 'リ', 'ヤ', 'ト'])
  })

  it('normaliza hiragana con dakuten y kana pequeño', () => {
    expect(normalizeNameToBaseKana('がっこう')).toEqual(['か', 'つ', 'こ', 'う'])
    expect(normalizeNameToBaseKana('きゃ')).toEqual(['き', 'や'])
  })
})

describe('toKatakana / toHiragana', () => {
  it('convierte entre silabarios y deja intacto lo demás', () => {
    expect(toKatakana('あ')).toBe('ア')
    expect(toKatakana('ん')).toBe('ン')
    expect(toKatakana('カ')).toBe('カ')
    expect(toKatakana('ー')).toBe('ー')
    expect(toHiragana('ア')).toBe('あ')
    expect(toHiragana('ン')).toBe('ん')
  })
})

describe('allKanaChars', () => {
  it('devuelve 46 caracteres por silabario', () => {
    expect(allKanaChars('hiragana')).toHaveLength(46)
    expect(allKanaChars('katakana')).toHaveLength(46)
  })
})
