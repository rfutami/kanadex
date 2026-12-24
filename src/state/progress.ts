import { CALIBRATION } from '../engine/calibration'
import { toKatakana } from '../data/kana'

export type KanaStatus = 'locked' | 'learning' | 'mastered'

export interface KanaProgress {
  kanaId: string
  status: KanaStatus
  bestScore: number
  freeAttempts: number
  guidedAttempts: number
  lastPracticed: number
}

export function isMastered(p: KanaProgress): boolean {
  return (
    p.freeAttempts >= CALIBRATION.MASTERY_FREE_ATTEMPTS ||
    p.guidedAttempts >= CALIBRATION.MASTERY_GUIDED_ATTEMPTS
  )
}

export function recordAttempt(
  prev: KanaProgress | undefined,
  kanaId: string,
  score: number,
  mode: 'free' | 'guided',
  now: number = Date.now(),
): KanaProgress {
  const base = prev ?? {
    kanaId,
    status: 'learning' as KanaStatus,
    bestScore: 0,
    freeAttempts: 0,
    guidedAttempts: 0,
    lastPracticed: 0,
  }
  const entry: KanaProgress = {
    kanaId,
    status: base.status === 'locked' ? 'learning' : base.status,
    bestScore: Math.max(base.bestScore, score),
    freeAttempts: base.freeAttempts,
    guidedAttempts: base.guidedAttempts,
    lastPracticed: now,
  }
  if (score >= CALIBRATION.MASTERY_SCORE) {
    if (mode === 'free') entry.freeAttempts += 1
    else entry.guidedAttempts += 1
  }
  if (isMastered(entry)) entry.status = 'mastered'
  return entry
}

export function routeScore(
  row: ReadonlyArray<readonly [string, string]>,
  progress: Record<string, KanaProgress>,
): number {
  if (row.length === 0) return 0
  const total = row.reduce((sum, [c]) => sum + (progress[c]?.bestScore ?? 0), 0)
  return Math.round(total / row.length)
}

export function masteredKanaIds(progress: Record<string, KanaProgress>): Set<string> {
  const ids = new Set<string>()
  for (const [id, p] of Object.entries(progress)) {
    if (isMastered(p)) ids.add(toKatakana(id))
  }
  return ids
}
