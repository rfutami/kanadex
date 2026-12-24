import type { KanaData } from '../engine/types'
import type { PokemonData } from '../data/pokemon'

export interface LessonTarget {
  kana: KanaData
  pokemon?: PokemonData
  kanaQueue?: KanaData[]
  kanaGroup?: KanaData[]
  practiceName?: boolean
}
