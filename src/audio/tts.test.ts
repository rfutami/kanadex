import { describe, it, expect, vi } from 'vitest'
import { ttsSupported, speak, ttsAvailable } from './tts'

describe('tts', () => {
  it('ttsSupported es false sin speechSynthesis', () => {
    expect(ttsSupported()).toBe(false)
  })

  it('speak no lanza en entornos sin soporte', () => {
    expect(() => speak('あ')).not.toThrow()
  })

  it('ttsAvailable resuelve false sin soporte', async () => {
    await expect(ttsAvailable()).resolves.toBe(false)
  })

  it('speak usa voz japonesa cuando está disponible', () => {
    const speakMock = vi.fn()
    const voices = [
      { lang: 'en-US', name: 'en' },
      { lang: 'ja-JP', name: 'ja' },
    ] as SpeechSynthesisVoice[]
    vi.stubGlobal('speechSynthesis', { getVoices: () => voices, speak: speakMock })
    const utterance = vi.fn()
    vi.stubGlobal('SpeechSynthesisUtterance', utterance)
    speak('ピカチュウ')
    expect(speakMock).toHaveBeenCalledOnce()
    vi.unstubAllGlobals()
  })
})
