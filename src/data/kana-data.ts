import raw from './generated/kana-data.json'
import type { KanaData } from '../engine/types'

const KANA: Record<string, KanaData> = {}
for (const entry of raw.kana) {
  KANA[entry.id] = {
    id: entry.id,
    script: entry.script === 'katakana' ? 'katakana' : 'hiragana',
    strokes: entry.strokes.map((stroke) => ({
      number: stroke.number,
      points: stroke.points.map(([x, y]) => ({ x, y })),
    })),
  }
}

export function getKana(id: string): KanaData | undefined {
  return KANA[id]
}

export function allKanaData(): KanaData[] {
  return Object.values(KANA)
}
