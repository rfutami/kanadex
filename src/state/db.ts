import { get, set } from 'idb-keyval'
import type { KanaProgress } from './progress'
import type { Settings } from './settings'

export const DB_KEYS = {
  progress: 'kana-progress',
  pokedex: 'pokedex',
  settings: 'settings',
} as const

export async function loadProgress(): Promise<Record<string, KanaProgress>> {
  return (await get<Record<string, KanaProgress>>(DB_KEYS.progress)) ?? {}
}

export async function saveProgress(progress: Record<string, KanaProgress>): Promise<void> {
  await set(DB_KEYS.progress, progress)
}

export async function loadPokedex(): Promise<Record<string, number>> {
  return (await get<Record<string, number>>(DB_KEYS.pokedex)) ?? {}
}

export async function savePokedex(pokedex: Record<string, number>): Promise<void> {
  await set(DB_KEYS.pokedex, pokedex)
}

export async function loadSettings(): Promise<Settings | undefined> {
  return get<Settings>(DB_KEYS.settings)
}

export async function saveSettings(settings: Settings): Promise<void> {
  await set(DB_KEYS.settings, settings)
}
