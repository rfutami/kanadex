import { describe, it, expect } from 'vitest'
import { kanaToPokemonMap, remainingKanaForPokemon, isPokemonCaught } from './derive'
import { byId } from './pokemon'
import type { PokemonData } from './pokemon'

const pikachu = byId(25) as PokemonData

describe('kanaToPokemonMap', () => {
  it('mapea ヒ a Pikachu', () => {
    const map = kanaToPokemonMap([pikachu])
    expect(map.get('ヒ')).toEqual([25])
  })

  it('deduplica kana repetidos en el nombre (タッツー)', () => {
    const horsea = byId(116) as PokemonData
    const map = kanaToPokemonMap([horsea])
    expect(map.get('ツ')).toEqual([116])
  })
})

describe('remainingKanaForPokemon', () => {
  it('lista los kana del nombre no dominados', () => {
    expect(remainingKanaForPokemon(pikachu, new Set(['ヒ', 'カ', 'チ']))).toEqual(['ユ', 'ウ'])
  })

  it('vacío si todos dominados', () => {
    expect(remainingKanaForPokemon(pikachu, new Set(['ヒ', 'カ', 'チ', 'ユ', 'ウ']))).toEqual([])
  })

  it('deduplica kana repetidos (タッツー)', () => {
    const horsea = byId(116) as PokemonData
    expect(remainingKanaForPokemon(horsea, new Set())).toEqual(['タ', 'ツ'])
  })
})

describe('isPokemonCaught', () => {
  it('verdadero solo con todos los kana dominados', () => {
    expect(isPokemonCaught(pikachu, new Set(['ヒ', 'カ', 'チ', 'ユ']))).toBe(false)
    expect(isPokemonCaught(pikachu, new Set(['ヒ', 'カ', 'チ', 'ユ', 'ウ']))).toBe(true)
  })

  it('falso si el nombre no contiene kana', () => {
    const empty = { ...pikachu, nameJP: 'ー' }
    expect(isPokemonCaught(empty, new Set(['ツ']))).toBe(false)
  })
})

describe('byId', () => {
  it('devuelve undefined para un id inexistente', () => {
    expect(byId(999)).toBeUndefined()
  })
})
