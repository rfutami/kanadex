import type { Stroke } from './types'

export function resample(stroke: Stroke, n: number): Stroke {
  if (stroke.length < 2) return stroke
  const dists: number[] = [0]
  let total = 0
  for (let i = 1; i < stroke.length; i++) {
    total += Math.hypot(stroke[i].x - stroke[i - 1].x, stroke[i].y - stroke[i - 1].y)
    dists.push(total)
  }
  if (total === 0) return Array(n).fill(stroke[0])
  const out: Stroke = [stroke[0]]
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
  out.push(stroke[stroke.length - 1])
  return out
}

export function smooth(stroke: Stroke, window = 3): Stroke {
  if (stroke.length < 3) return stroke
  const half = Math.floor(window / 2)
  return stroke.map((_, i) => {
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
    return { x: sx / count, y: sy / count }
  })
}

export interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function boundsOf(strokes: Stroke[]): Bounds {
  const xs: number[] = []
  const ys: number[] = []
  for (const s of strokes) {
    for (const p of s) {
      xs.push(p.x)
      ys.push(p.y)
    }
  }
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  }
}

export function normalize(
  strokes: Stroke[],
  size: number,
): { strokes: Stroke[]; scale: number; offset: { x: number; y: number } } {
  const b = boundsOf(strokes)
  const w = Math.max(b.maxX - b.minX, 1e-6)
  const h = Math.max(b.maxY - b.minY, 1e-6)
  const scale = size / Math.max(w, h)
  const offset = {
    x: size / 2 - ((b.minX + b.maxX) / 2) * scale,
    y: size / 2 - ((b.minY + b.maxY) / 2) * scale,
  }
  return {
    strokes: strokes.map((s) => s.map((p) => ({ x: p.x * scale + offset.x, y: p.y * scale + offset.y }))),
    scale,
    offset,
  }
}
