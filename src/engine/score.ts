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

  const missing = userStrokes.length < kana.strokes.length
  const extra = userStrokes.length > kana.strokes.length
  if (missing) {
    const countErr = checkStrokeCount(userStrokes.length, kana.strokes.length)
    if (countErr) errors.push(countErr)
  }
  if (extra) {
    const brokenErr = checkBrokenStroke(userStrokes.length, kana.strokes.length)
    if (brokenErr) errors.push(brokenErr)
  }
  if (results.some((r) => r.matchedRef >= 0 && !r.orderOk)) {
    const orderErr = checkOrder(results)
    if (orderErr) errors.push(orderErr)
  }

  for (const r of results) {
    if (r.matchedRef >= 0 && r.direction < 30) {
      errors.push({ type: 'direction', message: `Trazo ${r.index + 1}: dirección invertida` })
    }
  }

  const totalOverall = results.reduce((s, r) => s + r.overall, 0)
  const denominator = Math.max(kana.strokes.length, results.length, 1)
  const meanOverall = totalOverall / denominator
  const orderScore = orderComponent(results)
  const base = meanOverall * (1 - CALIBRATION.ORDER_FRACTION) + orderScore * CALIBRATION.ORDER_FRACTION
  const countPenalty = missing || extra ? 20 : 0
  const raw = clamp(base - countPenalty, 0, 100)
  let score = Math.round(clamp(raw * CALIBRATION.SEVERITY_MULTIPLIER[severity], 0, 100))
  if (errors.length > 0) {
    score = Math.min(score, CALIBRATION.MASTERY_SCORE - 1)
  }

  return { score, strokeResults: results, errors }
}
