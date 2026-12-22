export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function speak(text: string): void {
  if (!ttsSupported()) return
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'ja-JP'
  const voices = window.speechSynthesis.getVoices()
  const jaVoice = voices.find((v) => v.lang.startsWith('ja'))
  if (jaVoice) utterance.voice = jaVoice
  window.speechSynthesis.speak(utterance)
}
