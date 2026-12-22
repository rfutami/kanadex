import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { toRomaji } from 'wanakana'

const CACHE_DIR = 'data-source/pokeapi'
const OUT_FILE = 'src/data/generated/pokemon-data.json'
const GEN = 1
const EXPECTED = 151

export function validatePokemonData(pokemon) {
  if (pokemon.length !== EXPECTED) {
    throw new Error(`Se esperaban ${EXPECTED} pokemon, hay ${pokemon.length}`)
  }
  const ids = new Set()
  for (const p of pokemon) {
    if (!Number.isInteger(p.id) || p.id < 1 || p.id > EXPECTED) {
      throw new Error(`id inválido: ${p.id}`)
    }
    if (ids.has(p.id)) throw new Error(`id duplicado: ${p.id}`)
    ids.add(p.id)
    for (const field of ['nameJP', 'nameJPromaji', 'nameOccidental']) {
      if (!p[field] || p[field].trim() === '') {
        throw new Error(`${field} vacío en pokemon ${p.id}`)
      }
    }
  }
}

const list = JSON.parse(await readFile(path.join(CACHE_DIR, 'species-list.json'), 'utf8'))
const pokemon = []
for (const item of list.results) {
  const sp = JSON.parse(await readFile(path.join(CACHE_DIR, `${item.name}.json`), 'utf8'))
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
await mkdir('src/data/generated', { recursive: true })
await writeFile(OUT_FILE, JSON.stringify({ generatedAt: new Date().toISOString(), pokemon }, null, 2))
console.log('OK —', pokemon.length, 'pokemon escritos en', OUT_FILE)
