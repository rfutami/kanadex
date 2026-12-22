import { describe, it, expect, beforeEach } from 'vitest'
import { loadProgress, saveProgress, loadPokedex, savePokedex, loadSettings, saveSettings } from './db'
import { DEFAULT_SETTINGS } from './settings'
import type { KanaProgress } from './progress'

beforeEach(() => {
  localStorage.clear()
})

describe('db (respaldo localStorage sin IndexedDB)', () => {
  it('progress: default vacío y roundtrip', async () => {
    expect(await loadProgress()).toEqual({})
    const progress: Record<string, KanaProgress> = {
      'あ': { kanaId: 'あ', status: 'learning', bestScore: 70, freeAttempts: 0, guidedAttempts: 0, lastPracticed: 1 },
    }
    await saveProgress(progress)
    expect(await loadProgress()).toEqual(progress)
  })

  it('pokedex: default vacío y roundtrip', async () => {
    expect(await loadPokedex()).toEqual({})
    await savePokedex({ '25': 123 })
    expect(await loadPokedex()).toEqual({ 25: 123 })
  })

  it('settings: default undefined y roundtrip', async () => {
    expect(await loadSettings()).toBeUndefined()
    await saveSettings(DEFAULT_SETTINGS)
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS)
  })
})
