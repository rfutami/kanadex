import { CALIBRATION } from './calibration'
import { resample, boundsOf } from './ink'
import type { KanaData, Point, Stroke, StrokeResult } from './types'

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

interface Projection {
  distance: number
  tx: number
  ty: number
}

function projectOnSegment(p: Point, a: Point, b: Point): Projection {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return { distance: Math.hypot(p.x - a.x, p.y - a.y), tx: 0, ty: 0 }
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq, 0, 1)
  const len = Math.sqrt(lenSq)
  return {
    distance: Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t)),
    tx: dx / len,
    ty: dy / len,
  }
}

function minDistanceToPolyline(p: Point, polyline: Point[]): number {
  if (polyline.length === 1) return Math.hypot(p.x - polyline[0].x, p.y - polyline[0].y)
  let best = Infinity
  for (let i = 0; i < polyline.length - 1; i++) {
    const d = projectOnSegment(p, polyline[i], polyline[i + 1]).distance
    if (d < best) best = d
  }
  return best
}

function averageDistance(from: Point[], toPolyline: Point[]): number {
  let sum = 0
  for (const p of from) sum += minDistanceToPolyline(p, toPolyline)
  return sum / from.length
}

function bboxDiagonal(stroke: Stroke): number {
  const b = boundsOf([stroke])
  return Math.hypot(b.maxX - b.minX, b.maxY - b.minY) || 1
}

export function scoreShape(user: Stroke, ref: Stroke): number {
  const u = resample(user, CALIBRATION.RESAMPLE_N)
  const r = resample(ref, CALIBRATION.RESAMPLE_N)
  if (u.length === 0 || r.length === 0) return 0
  const avg = (averageDistance(u, r) + averageDistance(r, u)) / 2
  const tolerance = Math.max(
    bboxDiagonal(r) * CALIBRATION.SHAPE_TOLERANCE_FRACTION,
    CALIBRATION.MIN_SHAPE_TOLERANCE,
  )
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
      if (a.x === b.x && a.y === b.y) continue
      const proj = projectOnSegment({ x: mx, y: my }, a, b)
      if (proj.distance < best) {
        best = proj.distance
        tx = proj.tx
        ty = proj.ty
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
  if (user.length === 0 || ref.length === 0) return 0
  const bu = boundsOf([user])
  const br = boundsOf([ref])
  const cux = (bu.minX + bu.maxX) / 2
  const cuy = (bu.minY + bu.maxY) / 2
  const crx = (br.minX + br.maxX) / 2
  const cry = (br.minY + br.maxY) / 2
  const offset = Math.hypot(cux - crx, cuy - cry)
  const du = Math.hypot(bu.maxX - bu.minX, bu.maxY - bu.minY)
  const dr = Math.hypot(br.maxX - br.minX, br.maxY - br.minY)
  const sizeRatio = Math.min(du, dr) / Math.max(du, dr, 1e-6)
  const posScore = clamp((1 - offset * CALIBRATION.POSITION_OFFSET_PENALTY) * 100, 0, 100)
  const floor = CALIBRATION.POSITION_SIZE_FLOOR
  return posScore * (floor + (1 - floor) * sizeRatio)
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
  const byIndex = new Map<number, StrokeResult>()
  for (const c of candidates) {
    if (usedUser.has(c.u) || usedRef.has(c.r)) continue
    usedUser.add(c.u)
    usedRef.add(c.r)
    const direction = scoreDirection(userStrokes[c.u], kana.strokes[c.r].points)
    const position = scorePosition(userStrokes[c.u], kana.strokes[c.r].points)
    byIndex.set(c.u, buildStrokeResult(c.u, c.r, c.shape, direction, position))
  }
  return userStrokes.map(
    (_, i) =>
      byIndex.get(i) ?? {
        index: i,
        matchedRef: -1,
        orderOk: false,
        shape: 0,
        direction: 0,
        position: 0,
        overall: 0,
      },
  )
}
