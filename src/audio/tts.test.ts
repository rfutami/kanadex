import { describe, it, expect, vi, afterEach } from 'vitest'
import { ttsSupported, speak, ttsAvailable } from './tts'

function stubSpeech(voices: SpeechSynthesisVoice[] = [], onAdd?: (cb: () => void) => void) {
  const speech = {
    getVoices: () => voices,
    speak: vi.fn(),
    addEventListener: vi.fn((_: string, cb: () => void) => {
      onAdd?.(cb)
    }),
    removeEventListener: vi.fn(),
  }
  const created: { text: string; lang: string; voice?: SpeechSynthesisVoice }[] = []
  class UtteranceMock {
    lang = ''
    voice?: SpeechSynthesisVoice
    text: string
    constructor(text: string) {
      this.text = text
      created.push(this)
    }
  }
  vi.stubGlobal('speechSynthesis', speech)
  vi.stubGlobal('SpeechSynthesisUtterance', UtteranceMock)
  return { speech, created }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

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

  it('speak fija lang ja-JP, usa la voz japonesa y habla', () => {
    const ja = { lang: 'ja-JP', name: 'ja' } as SpeechSynthesisVoice
    const { speech, created } = stubSpeech([{ lang: 'en-US', name: 'en' } as SpeechSynthesisVoice, ja])
    speak('ピカチュウ')
    expect(speech.speak).toHaveBeenCalledOnce()
    expect(created[0].text).toBe('ピカチュウ')
    expect(created[0].lang).toBe('ja-JP')
    expect(created[0].voice).toBe(ja)
  })

  it('ttsAvailable detecta voces ja ya cargadas', async () => {
    stubSpeech([{ lang: 'ja-JP', name: 'ja' } as SpeechSynthesisVoice])
    await expect(ttsAvailable()).resolves.toBe(true)
    vi.unstubAllGlobals()
    stubSpeech([{ lang: 'en-US', name: 'en' } as SpeechSynthesisVoice])
    await expect(ttsAvailable()).resolves.toBe(false)
  })

  it('ttsAvailable resuelve true cuando llega una voz japonesa por voiceschanged', async () => {
    let notify: (() => void) | undefined
    const voices: SpeechSynthesisVoice[] = []
    const { speech } = stubSpeech(voices, (cb) => {
      notify = cb
    })
    const pending = ttsAvailable()
    voices.push({ lang: 'ja-JP', name: 'ja' } as SpeechSynthesisVoice)
    notify?.()
    await expect(pending).resolves.toBe(true)
    expect(speech.removeEventListener).toHaveBeenCalled()
  })

  it('ttsAvailable resuelve false a los 3s si no llegan voces y limpia el listener', async () => {
    vi.useFakeTimers()
    const { speech } = stubSpeech([])
    const pending = ttsAvailable()
    vi.advanceTimersByTime(3000)
    await expect(pending).resolves.toBe(false)
    expect(speech.removeEventListener).toHaveBeenCalled()
  })
})
