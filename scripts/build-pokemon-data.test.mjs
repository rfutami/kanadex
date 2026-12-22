import { describe, expect, it } from 'vitest'
import { validatePokemonData } from './build-pokemon-data.mjs'

function makePokemon(id, overrides = {}) {
  return {
    id,
    nameJP: 'ピカチュウ',
    nameJPromaji: 'pikachuu',
    nameOccidental: 'Pikachu',
    spriteUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
    artworkUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,
    generation: 1,
    ...overrides,
  }
}

function makeList() {
  return Array.from({ length: 151 }, (_, i) => makePokemon(i + 1))
}

function listWith(index, overrides) {
  const list = makeList()
  list[index] = { ...list[index], ...overrides }
  return list
}

describe('validatePokemonData', () => {
  it('acepta una lista válida de 151 pokemon con ids 1..151', () => {
    expect(() => validatePokemonData(makeList())).not.toThrow()
  })

  it('rechaza listas que no sean arrays', () => {
    expect(() => validatePokemonData(null)).toThrow(/array/)
    expect(() => validatePokemonData({})).toThrow(/array/)
  })

  it('rechaza un número incorrecto de pokemon', () => {
    expect(() => validatePokemonData(makeList().slice(0, 150))).toThrow(/151/)
    expect(() => validatePokemonData([...makeList(), makePokemon(152)])).toThrow(/151/)
  })

  it('rechaza ids duplicados', () => {
    expect(() => validatePokemonData(listWith(1, { id: 1 }))).toThrow(/duplicado/)
  })

  it('rechaza ids fuera de rango o no enteros', () => {
    expect(() => validatePokemonData(listWith(0, { id: 0 }))).toThrow(/id fuera de rango/)
    expect(() => validatePokemonData(listWith(0, { id: 152 }))).toThrow(/id fuera de rango/)
    expect(() => validatePokemonData(listWith(0, { id: 1.5 }))).toThrow(/id inválido/)
    expect(() => validatePokemonData(listWith(0, { id: '1' }))).toThrow(/id inválido/)
  })

  it('rechaza nombres vacíos o solo con espacios', () => {
    for (const value of ['', '   ']) {
      expect(() => validatePokemonData(listWith(0, { nameJP: value }))).toThrow(/nameJP vacío/)
      expect(() => validatePokemonData(listWith(0, { nameJPromaji: value }))).toThrow(/nameJPromaji vacío/)
      expect(() => validatePokemonData(listWith(0, { nameOccidental: value }))).toThrow(/nameOccidental vacío/)
    }
  })

  it('rechaza campos de texto que no sean string con un error claro', () => {
    const cases = {
      nameJP: 123,
      nameJPromaji: null,
      nameOccidental: ['Pikachu'],
      spriteUrl: undefined,
      artworkUrl: 42,
    }
    for (const [field, value] of Object.entries(cases)) {
      expect(() => validatePokemonData(listWith(0, { [field]: value }))).toThrow(
        new RegExp(`${field} debe ser string`),
      )
    }
  })

  it('rechaza nameJP sin ningún carácter kana', () => {
    expect(() => validatePokemonData(listWith(0, { nameJP: 'Pikachu' }))).toThrow(/nameJP sin kana/)
  })

  it('rechaza nameJPromaji con mayúsculas, no-ASCII o kana', () => {
    for (const value of ['Pikachuu', 'pikachū', 'ぴかちゅう', 'pika chuu', 'pika-chuu']) {
      expect(() => validatePokemonData(listWith(0, { nameJPromaji: value }))).toThrow(/nameJPromaji/)
    }
  })

  it('rechaza spriteUrl y artworkUrl ausentes o con patrón inválido', () => {
    expect(() => validatePokemonData(listWith(0, { spriteUrl: undefined }))).toThrow(/spriteUrl/)
    expect(() => validatePokemonData(listWith(0, { artworkUrl: null }))).toThrow(/artworkUrl/)
    expect(() =>
      validatePokemonData(listWith(0, { spriteUrl: 'https://example.com/25.png' })),
    ).toThrow(/spriteUrl inválida/)
    expect(() =>
      validatePokemonData(
        listWith(0, {
          spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/2.png',
        }),
      ),
    ).toThrow(/spriteUrl inválida/)
    expect(() =>
      validatePokemonData(
        listWith(0, {
          spriteUrl: 'http://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png',
        }),
      ),
    ).toThrow(/spriteUrl inválida/)
    expect(() =>
      validatePokemonData(listWith(0, { artworkUrl: 'https://example.com/artwork/1.png' })),
    ).toThrow(/artworkUrl inválida/)
    expect(() =>
      validatePokemonData(
        listWith(0, {
          artworkUrl:
            'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/2.png',
        }),
      ),
    ).toThrow(/artworkUrl inválida/)
  })

  it('rechaza generation distinta de 1', () => {
    expect(() => validatePokemonData(listWith(0, { generation: 2 }))).toThrow(/generation/)
    expect(() => validatePokemonData(listWith(0, { generation: '1' }))).toThrow(/generation/)
    expect(() => validatePokemonData(listWith(0, { generation: undefined }))).toThrow(/generation/)
  })
})
