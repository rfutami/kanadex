import { describe, it, expect, vi, afterEach } from 'vitest'
import { playSfx, sfxSupported } from './sfx'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('sfx', () => {
  it('no lanza sin AudioContext', () => {
    expect(sfxSupported()).toBe(false)
    expect(() => playSfx('click')).not.toThrow()
    expect(() => playSfx('capture')).not.toThrow()
  })

  it('programa osciladores cuando hay AudioContext', () => {
    const osc = {
      type: '',
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }
    const gain = {
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
    }
    const ctx = {
      state: 'running',
      currentTime: 0,
      destination: {},
      createOscillator: vi.fn(() => osc),
      createGain: vi.fn(() => gain),
      resume: vi.fn(),
    }
    class MockAudioContext {
      state = ctx.state
      currentTime = ctx.currentTime
      destination = ctx.destination
      createOscillator = ctx.createOscillator
      createGain = ctx.createGain
      resume = ctx.resume
    }
    vi.stubGlobal('AudioContext', MockAudioContext)
    expect(sfxSupported()).toBe(true)
    playSfx('capture')
    expect(ctx.createOscillator).toHaveBeenCalledTimes(4)
    expect(osc.start).toHaveBeenCalled()
    expect(osc.stop).toHaveBeenCalled()
    playSfx('correct')
    expect(ctx.createOscillator).toHaveBeenCalledTimes(6)
  })
})
