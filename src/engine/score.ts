import { CALIBRATION } from './calibration'
import { analyzeStrokes } from './match'
import { checkStrokeCount, checkBrokenStroke, checkOrder, orderComponent } from './rules'
import type { KanaData, KanaError, KanaResult, Stroke, StrokeResult } from './types'

export interface ScoringOptions {
  severity?: 'child' | 'adult'
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

export function scoreKana(
  userStrokes: Stroke[],
  kana: KanaData,
  opts: ScoringOptions = {},
): KanaResult {
  const severity = opts.severity ?? 'adult'
  const results: StrokeResult[] = analyzeStrokes(userStrokes, kana)
  const errors: KanaError[] = []

  const countErr = checkStrokeCount(userStrokes.length, kana.strokes.length)
  if (countErr) errors.push(countErr)
  const brokenErr = checkBrokenStroke(userStrokes.length, kana.strokes.length)
  if (brokenErr) errors.push(brokenErr)
  if (userStrokes.length === kana.strokes.length) {
    const orderErr = checkOrder(results)
    if (orderErr) errors.push(orderErr)
  }

  for (const r of results) {
    if (r.matchedRef >= 0 && r.direction < 30) {
      errors.push({ type: 'direction', message: `Trazo ${r.index + 1}: dirección invertida` })
    }
  }

  const meanOverall = results.length
    ? results.reduce((s, r) => s + r.overall, 0) / results.length
    : 0
  const orderScore = orderComponent(results)
  const base = meanOverall * (1 - CALIBRATION.ORDER_FRACTION) + orderScore * CALIBRATION.ORDER_FRACTION
  const countPenalty = countErr ? 20 : 0
  const raw = clamp(base - countPenalty, 0, 100)
  const score = Math.round(clamp(raw * CALIBRATION.SEVERITY_MULTIPLIER[severity], 0, 100))

  return { score, strokeResults: results, errors }
}
