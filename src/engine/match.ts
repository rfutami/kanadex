import { CALIBRATION } from './calibration'
import { resample, boundsOf } from './ink'
import type { KanaData, Point, Stroke, StrokeResult } from './types'

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

function pointToSegmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq, 0, 1)
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t))
}

function minDistanceToPolyline(p: Point, polyline: Point[]): number {
  let best = Infinity
  for (let i = 0; i < polyline.length - 1; i++) {
    const d = pointToSegmentDistance(p, polyline[i], polyline[i + 1])
    if (d < best) best = d
  }
  return best
}

function bboxDiagonal(stroke: Stroke): number {
  const b = boundsOf([stroke])
  return Math.hypot(b.maxX - b.minX, b.maxY - b.minY) || 1
}

export function scoreShape(user: Stroke, ref: Stroke): number {
  const u = resample(user, CALIBRATION.RESAMPLE_N)
  const r = resample(ref, CALIBRATION.RESAMPLE_N)
  let sum = 0
  for (const p of u) sum += minDistanceToPolyline(p, r)
  const avg = sum / u.length
  const tolerance = bboxDiagonal(r) * CALIBRATION.SHAPE_TOLERANCE_FRACTION
  return clamp(100 - (avg / tolerance) * 100, 0, 100)
}

export function scoreDirection(user: Stroke, ref: Stroke): number {
  const u = resample(user, CALIBRATION.RESAMPLE_N)
  const r = resample(ref, CALIBRATION.RESAMPLE_N)
  if (u.length < 2 || r.length < 2) return 0
  let acc = 0
  let count = 0
  for (let i = 0; i < u.length - 1; i++) {
    const ux = u[i + 1].x - u[i].x
    const uy = u[i + 1].y - u[i].y
    const lu = Math.hypot(ux, uy)
    if (lu === 0) continue
    const mx = (u[i].x + u[i + 1].x) / 2
    const my = (u[i].y + u[i + 1].y) / 2
    let best = Infinity
    let tx = 0
    let ty = 0
    for (let j = 0; j < r.length - 1; j++) {
      const a = r[j]
      const b = r[j + 1]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const lenSq = dx * dx + dy * dy
      const t = lenSq === 0 ? 0 : clamp(((mx - a.x) * dx + (my - a.y) * dy) / lenSq, 0, 1)
      const d = Math.hypot(mx - (a.x + dx * t), my - (a.y + dy * t))
      if (d < best) {
        best = d
        const lr = Math.hypot(dx, dy) || 1
        tx = dx / lr
        ty = dy / lr
      }
    }
    const cos = (ux / lu) * tx + (uy / lu) * ty
    acc += Math.max(0, cos)
    count++
  }
  if (count === 0) return 0
  return (acc / count) * 100
}

export function scorePosition(user: Stroke, ref: Stroke): number {
  const bu = boundsOf([user])
  const br = boundsOf([ref])
  const cux = (bu.minX + bu.maxX) / 2
  const cuy = (bu.minY + bu.maxY) / 2
  const crx = (br.minX + br.maxX) / 2
  const cry = (br.minY + br.maxY) / 2
  const offset = Math.hypot(cux - crx, cuy - cry)
  const au = Math.max(bu.maxX - bu.minX, 1e-6) * Math.max(bu.maxY - bu.minY, 1e-6)
  const ar = Math.max(br.maxX - br.minX, 1e-6) * Math.max(br.maxY - br.minY, 1e-6)
  const sizeRatio = Math.min(au, ar) / Math.max(au, ar)
  const posScore = clamp((1 - offset * 1.4) * 100, 0, 100)
  return posScore * (0.5 + 0.5 * sizeRatio)
}

export function buildStrokeResult(
  index: number,
  matchedRef: number,
  shape: number,
  direction: number,
  position: number,
): StrokeResult {
  const w = CALIBRATION.WEIGHTS
  return {
    index,
    matchedRef,
    orderOk: matchedRef === index,
    shape,
    direction,
    position,
    overall: shape * w.shape + direction * w.direction + position * w.position,
  }
}

export function analyzeStrokes(userStrokes: Stroke[], kana: KanaData): StrokeResult[] {
  const candidates: { u: number; r: number; shape: number }[] = []
  for (let u = 0; u < userStrokes.length; u++) {
    for (let r = 0; r < kana.strokes.length; r++) {
      candidates.push({ u, r, shape: scoreShape(userStrokes[u], kana.strokes[r].points) })
    }
  }
  candidates.sort((a, b) => b.shape - a.shape)
  const usedUser = new Set<number>()
  const usedRef = new Set<number>()
  const results: StrokeResult[] = []
  for (const c of candidates) {
    if (usedUser.has(c.u) || usedRef.has(c.r)) continue
    usedUser.add(c.u)
    usedRef.add(c.r)
    const direction = scoreDirection(userStrokes[c.u], kana.strokes[c.r].points)
    const position = scorePosition(userStrokes[c.u], kana.strokes[c.r].points)
    results.push(buildStrokeResult(c.u, c.r, c.shape, direction, position))
  }
  return results.sort((a, b) => a.index - b.index)
}
