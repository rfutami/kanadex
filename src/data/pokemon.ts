import raw from './generated/pokemon-data.json'

export interface PokemonData {
  id: number
  nameJP: string
  nameJPromaji: string
  nameOccidental: string
  spriteUrl: string
  artworkUrl: string
  generation: number
}

export const POKEMON: readonly PokemonData[] = (raw as { pokemon: PokemonData[] }).pokemon

const BY_ID = new Map(POKEMON.map((p) => [p.id, p]))

export function byId(id: number): PokemonData | undefined {
  return BY_ID.get(id)
}
