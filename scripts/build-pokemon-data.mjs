import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { toRomaji } from 'wanakana'

const CACHE_DIR = 'data-source/pokeapi'
const OUT_FILE = 'src/data/generated/pokemon-data.json'
const GEN = 1
const EXPECTED = 151
const KANA_RE = /[\u3040-\u309F\u30A0-\u30FF]/
const ROMAJI_RE = /^[a-z]+$/

function requireNonEmptyString(pokemon, field) {
  const value = pokemon[field]
  if (typeof value !== 'string') {
    throw new Error(`${field} debe ser string en pokemon ${pokemon.id}`)
  }
  if (value.trim() === '') {
    throw new Error(`${field} vacío en pokemon ${pokemon.id}`)
  }
  return value
}

function validateUrls(pokemon) {
  const spriteUrl = requireNonEmptyString(pokemon, 'spriteUrl')
  const artworkUrl = requireNonEmptyString(pokemon, 'artworkUrl')
  const spritePattern = new RegExp(
    `^https://raw\\.githubusercontent\\.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}\\.png$`,
  )
  const artworkPattern = new RegExp(
    `^https://raw\\.githubusercontent\\.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemon.id}\\.png$`,
  )
  if (!spritePattern.test(spriteUrl)) {
    throw new Error(`spriteUrl inválida en pokemon ${pokemon.id}: "${spriteUrl}"`)
  }
  if (!artworkPattern.test(artworkUrl)) {
    throw new Error(`artworkUrl inválida en pokemon ${pokemon.id}: "${artworkUrl}"`)
  }
}

export function validatePokemonData(pokemon) {
  if (!Array.isArray(pokemon)) {
    throw new Error('La lista de pokemon debe ser un array')
  }
  if (pokemon.length !== EXPECTED) {
    throw new Error(`Se esperaban ${EXPECTED} pokemon, hay ${pokemon.length}`)
  }
  const ids = new Set()
  for (const p of pokemon) {
    if (p === null || typeof p !== 'object' || Array.isArray(p)) {
      throw new Error('Cada pokemon debe ser un objeto')
    }
    if (!Number.isInteger(p.id)) {
      throw new Error(`id inválido: ${p.id}`)
    }
    if (p.id < 1 || p.id > EXPECTED) {
      throw new Error(`id fuera de rango (1..${EXPECTED}): ${p.id}`)
    }
    if (ids.has(p.id)) {
      throw new Error(`id duplicado: ${p.id}`)
    }
    ids.add(p.id)
    if (p.generation !== GEN) {
      throw new Error(`generation distinta de ${GEN} en pokemon ${p.id}: ${p.generation}`)
    }
    const nameJP = requireNonEmptyString(p, 'nameJP')
    const nameJPromaji = requireNonEmptyString(p, 'nameJPromaji')
    requireNonEmptyString(p, 'nameOccidental')
    if (!KANA_RE.test(nameJP)) {
      throw new Error(`nameJP sin kana en pokemon ${p.id}: "${nameJP}"`)
    }
    if (!ROMAJI_RE.test(nameJPromaji)) {
      throw new Error(
        `nameJPromaji inválido en pokemon ${p.id}: "${nameJPromaji}" (debe ser ASCII minúsculas)`,
      )
    }
    validateUrls(p)
  }
}

export async function buildPokemonData({ cacheDir = CACHE_DIR, outFile = OUT_FILE } = {}) {
  const list = JSON.parse(await readFile(path.join(cacheDir, 'species-list.json'), 'utf8'))
  const pokemon = []
  for (const item of list.results) {
    const sp = JSON.parse(await readFile(path.join(cacheDir, `${item.name}.json`), 'utf8'))
    const jp = sp.names.find((n) => n.language.name.toLowerCase() === 'ja-hrkt')?.name ?? ''
    const en = sp.names.find((n) => n.language.name === 'en')?.name ?? ''
    const jpClean = jp.replace(/[^\u30A0-\u30FF\u3040-\u309F]/g, '')
    pokemon.push({
      id: sp.id,
      nameJP: jp,
      nameJPromaji: toRomaji(jpClean),
      nameOccidental: en,
      spriteUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${sp.id}.png`,
      artworkUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${sp.id}.png`,
      generation: GEN,
    })
  }
  pokemon.sort((a, b) => a.id - b.id)
  validatePokemonData(pokemon)
  await mkdir(path.dirname(outFile), { recursive: true })
  await writeFile(outFile, JSON.stringify({ generatedAt: new Date().toISOString(), pokemon }, null, 2))
  console.log('OK —', pokemon.length, 'pokemon escritos en', outFile)
  return pokemon
}

const isMain = process.argv[1] !== undefined
  && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isMain) {
  await buildPokemonData()
}
