import { describe, it, expect, beforeEach, vi } from 'vitest'
import { loadProgress, saveProgress, loadPokedex, savePokedex, loadSettings, saveSettings, resetProgress } from './db'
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

  it('resetProgress borra progreso y pokédex pero conserva ajustes', async () => {
    await saveProgress({
      'ア': { kanaId: 'ア', status: 'mastered', bestScore: 90, freeAttempts: 3, guidedAttempts: 0, lastPracticed: 1 },
    })
    await savePokedex({ '25': 123 })
    await saveSettings({ ...DEFAULT_SETTINGS, severity: 'child' })
    await resetProgress()
    expect(await loadProgress()).toEqual({})
    expect(await loadPokedex()).toEqual({})
    expect(await loadSettings()).toMatchObject({ severity: 'child' })
  })

  it('si IndexedDB falla, lee del respaldo localStorage', async () => {
    localStorage.setItem('kana-progress', JSON.stringify({ 'あ': { kanaId: 'あ', status: 'learning', bestScore: 1, freeAttempts: 0, guidedAttempts: 0, lastPracticed: 1 } }))
    vi.stubGlobal('indexedDB', { open: () => { throw new Error('sin idb') } })
    const progress = await loadProgress()
    vi.unstubAllGlobals()
    expect(progress['あ']).toBeDefined()
  })
})
