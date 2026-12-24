type SfxName = 'click' | 'correct' | 'wrong' | 'capture'

interface Note {
  freq: number
  start: number
  duration: number
  type?: OscillatorType
  gain?: number
}

const NOTES: Record<SfxName, Note[]> = {
  click: [{ freq: 720, start: 0, duration: 0.06, gain: 0.05 }],
  correct: [
    { freq: 660, start: 0, duration: 0.1, gain: 0.07 },
    { freq: 880, start: 0.09, duration: 0.14, gain: 0.07 },
  ],
  wrong: [
    { freq: 220, start: 0, duration: 0.12, gain: 0.07, type: 'sawtooth' },
    { freq: 170, start: 0.1, duration: 0.16, gain: 0.07, type: 'sawtooth' },
  ],
  capture: [
    { freq: 500, start: 0, duration: 0.08, gain: 0.07 },
    { freq: 660, start: 0.12, duration: 0.09, gain: 0.07 },
    { freq: 784, start: 0.23, duration: 0.09, gain: 0.07 },
    { freq: 1047, start: 0.35, duration: 0.28, gain: 0.09 },
  ],
}

type AudioContextCtor = typeof AudioContext

function audioContextCtor(): AudioContextCtor | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as typeof window & { webkitAudioContext?: AudioContextCtor }
  return w.AudioContext ?? w.webkitAudioContext
}

export function sfxSupported(): boolean {
  return typeof audioContextCtor() === 'function'
}

let cached: AudioContext | null = null

function getContext(): AudioContext | null {
  const Ctor = audioContextCtor()
  if (!Ctor) return null
  if (!cached) cached = new Ctor()
  if (cached.state === 'suspended') void cached.resume()
  return cached
}

export function playSfx(name: SfxName): void {
  const ctx = getContext()
  if (!ctx) return
  const now = ctx.currentTime
  for (const note of NOTES[name]) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = note.type ?? 'triangle'
    osc.frequency.setValueAtTime(note.freq, now + note.start)
    gain.gain.setValueAtTime(0.0001, now + note.start)
    gain.gain.exponentialRampToValueAtTime(note.gain ?? 0.07, now + note.start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + note.start)
    osc.stop(now + note.start + note.duration + 0.02)
  }
}
