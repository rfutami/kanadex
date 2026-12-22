import { normalizeNameToBaseKana } from './kana'
import type { PokemonData } from './pokemon'

export function kanaToPokemonMap(pokemon: readonly PokemonData[]): Map<string, number[]> {
  const map = new Map<string, number[]>()
  for (const p of pokemon) {
    const seen = new Set<string>()
    for (const k of normalizeNameToBaseKana(p.nameJP)) {
      if (seen.has(k)) continue
      seen.add(k)
      const list = map.get(k) ?? []
      list.push(p.id)
      map.set(k, list)
    }
  }
  return map
}

export function remainingKanaForPokemon(pokemon: PokemonData, masteredIds: Set<string>): string[] {
  const uniq = [...new Set(normalizeNameToBaseKana(pokemon.nameJP))]
  return uniq.filter((k) => !masteredIds.has(k))
}

export function isPokemonCaught(pokemon: PokemonData, masteredIds: Set<string>): boolean {
  const nameKana = [...new Set(normalizeNameToBaseKana(pokemon.nameJP))]
  return nameKana.length > 0 && nameKana.every((k) => masteredIds.has(k))
}
