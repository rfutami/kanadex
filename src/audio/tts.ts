export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function findJapaneseVoice(): SpeechSynthesisVoice | undefined {
  if (!ttsSupported()) return undefined
  return window.speechSynthesis.getVoices().find((v) => v.lang.startsWith('ja'))
}

export function speak(text: string): void {
  if (!ttsSupported()) return
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'ja-JP'
  const voice = findJapaneseVoice()
  if (voice) utterance.voice = voice
  window.speechSynthesis.speak(utterance)
}

export function ttsAvailable(): Promise<boolean> {
  if (!ttsSupported()) return Promise.resolve(false)
  return new Promise((resolve) => {
    const voices = window.speechSynthesis.getVoices()
    if (voices.length > 0) {
      resolve(voices.some((v) => v.lang.startsWith('ja')))
      return
    }
    let settled = false
    const onVoicesChanged = () => {
      if (settled) return
      settled = true
      resolve(window.speechSynthesis.getVoices().some((v) => v.lang.startsWith('ja')))
    }
    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged)
    setTimeout(() => {
      if (!settled) {
        settled = true
        resolve(false)
      }
    }, 3000)
  })
}
