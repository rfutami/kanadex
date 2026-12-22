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

export const POKEMON: PokemonData[] = (raw as { pokemon: PokemonData[] }).pokemon

export function byId(id: number): PokemonData | undefined {
  return POKEMON.find((p) => p.id === id)
}
