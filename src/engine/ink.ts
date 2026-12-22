import { CALIBRATION } from './calibration'
import type { Stroke } from './types'

export function resample(stroke: Stroke, n: number): Stroke {
  if (n <= 0) return []
  if (stroke.length < 2) return stroke.slice(0, 1)
  if (n === 1) return [stroke[0]]
  const dists: number[] = [0]
  let total = 0
  for (let i = 1; i < stroke.length; i++) {
    total += Math.hypot(stroke[i].x - stroke[i - 1].x, stroke[i].y - stroke[i - 1].y)
    dists.push(total)
  }
  if (total === 0) return Array.from({ length: n }, () => ({ ...stroke[0] }))
  const out: Stroke = [{ ...stroke[0] }]
  let seg = 0
  for (let k = 1; k < n - 1; k++) {
    const target = (total * k) / (n - 1)
    while (seg < dists.length - 2 && dists[seg + 1] < target) seg++
    const a = stroke[seg]
    const b = stroke[seg + 1]
    const len = dists[seg + 1] - dists[seg] || 1
    const t = (target - dists[seg]) / len
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
  }
  out.push({ ...stroke[stroke.length - 1] })
  return out
}

export function smooth(stroke: Stroke, window = 3): Stroke {
  if (window < 2 || stroke.length < 3) return stroke.map((p) => ({ ...p }))
  const half = Math.floor(window / 2)
  const out: Stroke = []
  for (let i = 0; i < stroke.length; i++) {
    const from = Math.max(0, i - half)
    const to = Math.min(stroke.length - 1, i + half)
    let sx = 0
    let sy = 0
    let count = 0
    for (let j = from; j <= to; j++) {
      sx += stroke[j].x
      sy += stroke[j].y
      count++
    }
    out.push({ x: sx / count, y: sy / count })
  }
  return out
}

export interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function boundsOf(strokes: Stroke[]): Bounds {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const s of strokes) {
    for (const p of s) {
      if (p.x < minX) minX = p.x
      if (p.x > maxX) maxX = p.x
      if (p.y < minY) minY = p.y
      if (p.y > maxY) maxY = p.y
    }
  }
  if (minX === Infinity) return { minX: 0, minY: 0, maxX: 0, maxY: 0 }
  return { minX, minY, maxX, maxY }
}

export function normalize(
  strokes: Stroke[],
  size: number,
): { strokes: Stroke[]; scale: number; offset: { x: number; y: number } } {
  const b = boundsOf(strokes)
  const hasPoints = strokes.some((s) => s.length > 0)
  const span = Math.max(b.maxX - b.minX, b.maxY - b.minY)
  const scale = span > 1e-6 ? size / span : 1
  const offset = {
    x: size / 2 - ((b.minX + b.maxX) / 2) * scale,
    y: size / 2 - ((b.minY + b.maxY) / 2) * scale,
  }
  if (!hasPoints) {
    return { strokes: [], scale, offset: { x: size / 2, y: size / 2 } }
  }
  return {
    strokes: strokes.map((s) => s.map((p) => ({ x: p.x * scale + offset.x, y: p.y * scale + offset.y }))),
    scale,
    offset,
  }
}

export function toUnitSpace(strokes: Stroke[], canvasSize: number = CALIBRATION.CANVAS_SIZE): Stroke[] {
  return strokes.map((s) =>
    smooth(s, CALIBRATION.SMOOTH_WINDOW).map((p) => ({ x: p.x / canvasSize, y: p.y / canvasSize })),
  )
}
