import { describe, it, expect } from 'vitest'
import { kanaToPokemonMap, remainingKanaForPokemon, isPokemonCaught } from './derive'
import { byId } from './pokemon'
import type { PokemonData } from './pokemon'

const pikachu = byId(25) as PokemonData

describe('kanaToPokemonMap', () => {
  it('mapea ヒ a Pikachu', () => {
    const map = kanaToPokemonMap([pikachu])
    expect(map.get('ヒ')).toContain(25)
  })
})

describe('remainingKanaForPokemon', () => {
  it('lista los kana del nombre no dominados', () => {
    expect(remainingKanaForPokemon(pikachu, new Set(['ヒ', 'カ', 'チ']))).toEqual(['ユ', 'ウ'])
  })

  it('vacío si todos dominados', () => {
    expect(remainingKanaForPokemon(pikachu, new Set(['ヒ', 'カ', 'チ', 'ユ', 'ウ']))).toEqual([])
  })
})

describe('isPokemonCaught', () => {
  it('verdadero solo con todos los kana dominados', () => {
    expect(isPokemonCaught(pikachu, new Set(['ヒ', 'カ', 'チ', 'ユ']))).toBe(false)
    expect(isPokemonCaught(pikachu, new Set(['ヒ', 'カ', 'チ', 'ユ', 'ウ']))).toBe(true)
  })
})
