export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function hasJapaneseVoice(voices: SpeechSynthesisVoice[]): boolean {
  return voices.some((v) => v.lang.startsWith('ja'))
}

function findJapaneseVoice(): SpeechSynthesisVoice | undefined {
  if (!ttsSupported()) return undefined
  return window.speechSynthesis.getVoices().find((v) => v.lang.startsWith('ja'))
}

export function speak(text: string): void {
  if (!ttsSupported() || typeof SpeechSynthesisUtterance === 'undefined') return
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'ja-JP'
  const voice = findJapaneseVoice()
  if (voice) utterance.voice = voice
  window.speechSynthesis.speak(utterance)
}

export function ttsAvailable(): Promise<boolean> {
  if (!ttsSupported()) return Promise.resolve(false)
  const synth = window.speechSynthesis
  return new Promise((resolve) => {
    let settled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    function finish(result: boolean) {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      synth.removeEventListener('voiceschanged', onVoicesChanged)
      resolve(result)
    }
    function onVoicesChanged() {
      finish(hasJapaneseVoice(synth.getVoices()))
    }
    const voices = synth.getVoices()
    if (voices.length > 0) {
      resolve(hasJapaneseVoice(voices))
      return
    }
    synth.addEventListener('voiceschanged', onVoicesChanged)
    timer = setTimeout(() => finish(false), 3000)
  })
}
