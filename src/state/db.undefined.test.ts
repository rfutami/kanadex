import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('idb-keyval', () => ({
  get: vi.fn().mockResolvedValue(undefined),
  set: vi.fn().mockResolvedValue(undefined),
}))

import { loadProgress } from './db'

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('indexedDB', {})
})

describe('db con IndexedDB disponible pero sin valor', () => {
  it('cae al respaldo localStorage cuando IndexedDB devuelve undefined', async () => {
    localStorage.setItem(
      'kana-progress',
      JSON.stringify({
        'あ': { kanaId: 'あ', status: 'learning', bestScore: 1, freeAttempts: 0, guidedAttempts: 0, lastPracticed: 1 },
      }),
    )
    const progress = await loadProgress()
    expect(progress['あ']).toBeDefined()
    vi.unstubAllGlobals()
  })
})
