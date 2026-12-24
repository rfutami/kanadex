import { get, set } from 'idb-keyval'
import type { KanaProgress } from './progress'
import type { Settings } from './settings'

export const DB_KEYS = {
  progress: 'kana-progress',
  pokedex: 'pokedex',
  settings: 'settings',
} as const

const memory = new Map<string, unknown>()

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined'
}

async function readValue<T>(key: string): Promise<T | undefined> {
  if (hasIndexedDb()) {
    try {
      const value = await get<T>(key)
      if (value !== undefined) return value
    } catch {
      /* usar respaldo */
    }
  }
  if (memory.has(key)) return memory.get(key) as T
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? undefined : (JSON.parse(raw) as T)
  } catch {
    return undefined
  }
}

async function writeValue<T>(key: string, value: T): Promise<void> {
  if (hasIndexedDb()) {
    try {
      await set(key, value)
      memory.delete(key)
      return
    } catch {
      /* usar respaldo */
    }
  }
  try {
    localStorage.setItem(key, JSON.stringify(value))
    memory.delete(key)
  } catch {
    memory.set(key, value)
  }
}

export async function loadProgress(): Promise<Record<string, KanaProgress>> {
  return (await readValue<Record<string, KanaProgress>>(DB_KEYS.progress)) ?? {}
}

export async function saveProgress(progress: Record<string, KanaProgress>): Promise<void> {
  await writeValue(DB_KEYS.progress, progress)
}

export async function loadPokedex(): Promise<Record<string, number>> {
  return (await readValue<Record<string, number>>(DB_KEYS.pokedex)) ?? {}
}

export async function savePokedex(pokedex: Record<string, number>): Promise<void> {
  await writeValue(DB_KEYS.pokedex, pokedex)
}

export async function loadSettings(): Promise<Settings | undefined> {
  return readValue<Settings>(DB_KEYS.settings)
}

export async function saveSettings(settings: Settings): Promise<void> {
  await writeValue(DB_KEYS.settings, settings)
}

export async function resetProgress(): Promise<void> {
  await saveProgress({})
  await savePokedex({})
}
