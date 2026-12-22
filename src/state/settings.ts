import type { Script } from '../data/kana'

export interface Settings {
  script: Script
  romaji: boolean
  strokeOrder: boolean
  audio: boolean
  severity: 'child' | 'adult'
}

export const DEFAULT_SETTINGS: Settings = {
  script: 'hiragana',
  romaji: true,
  strokeOrder: true,
  audio: true,
  severity: 'adult',
}
