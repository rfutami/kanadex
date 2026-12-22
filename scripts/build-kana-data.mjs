import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { pointsOnBezierCurves } from 'points-on-curve'
import { ALL } from './codepoints.mjs'

const IN_DIR = 'data-source/kanjivg'
const OUT_FILE = 'src/data/generated/kana-data.json'
const SAMPLE_N = 60

function resample(points, n) {
  if (points.length < 2) return points.length === 1 ? Array(n).fill(points[0]) : []
  const dists = [0]
  let total = 0
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
    dists.push(total)
  }
  if (total === 0) return Array(n).fill(points[0])
  const out = [points[0]]
  let seg = 0
  for (let k = 1; k < n - 1; k++) {
    const target = (total * k) / (n - 1)
    while (seg < dists.length - 2 && dists[seg + 1] < target) seg++
    const a = points[seg]
    const b = points[seg + 1]
    const len = dists[seg + 1] - dists[seg] || 1
    const t = (target - dists[seg]) / len
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  }
  out.push(points[points.length - 1])
  return out
}

function pointsOnCurve(d) {
  const tokens = d.match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?|[a-zA-Z]/g) ?? []
  const subpaths = []
  let sub = null
  let cx = 0, cy = 0, sx = 0, sy = 0
  let prev = ''
  let lastC2 = null
  let lastQ = null
  let cmd = ''
  let i = 0

  const isCmd = (t) => /^[a-zA-Z]$/.test(t)
  const read = () => Number(tokens[i++])
  const ensureSub = () => {
    if (!sub) {
      sub = { start: [cx, cy], segments: [] }
      subpaths.push(sub)
    }
  }
  const addLine = (x, y) => {
    ensureSub()
    const p0 = [cx, cy]
    const c1 = [p0[0] + (x - p0[0]) / 3, p0[1] + (y - p0[1]) / 3]
    const c2 = [p0[0] + ((x - p0[0]) * 2) / 3, p0[1] + ((y - p0[1]) * 2) / 3]
    sub.segments.push([c1, c2, [x, y]])
    cx = x
    cy = y
  }
  const addCubic = (c1, c2, p) => {
    ensureSub()
    sub.segments.push([c1, c2, p])
    cx = p[0]
    cy = p[1]
  }
  const addQuad = (q, p) => {
    const p0 = [cx, cy]
    const c1 = [p0[0] + ((q[0] - p0[0]) * 2) / 3, p0[1] + ((q[1] - p0[1]) * 2) / 3]
    const c2 = [p[0] + ((q[0] - p[0]) * 2) / 3, p[1] + ((q[1] - p[1]) * 2) / 3]
    addCubic(c1, c2, p)
  }

  while (i < tokens.length) {
    if (isCmd(tokens[i])) cmd = tokens[i++]
    else if (!cmd) throw new Error(`Path inválido: ${d}`)
    const rel = cmd === cmd.toLowerCase()
    const upper = cmd.toUpperCase()

    if (upper === 'M') {
      const x = read() + (rel ? cx : 0)
      const y = read() + (rel ? cy : 0)
      cx = x
      cy = y
      sx = x
      sy = y
      sub = { start: [x, y], segments: [] }
      subpaths.push(sub)
      cmd = rel ? 'l' : 'L'
      prev = 'M'
      lastC2 = null
      lastQ = null
    } else if (upper === 'L') {
      const x = read() + (rel ? cx : 0)
      const y = read() + (rel ? cy : 0)
      addLine(x, y)
      prev = upper
      lastC2 = null
      lastQ = null
    } else if (upper === 'H') {
      const x = read() + (rel ? cx : 0)
      addLine(x, cy)
      prev = upper
      lastC2 = null
      lastQ = null
    } else if (upper === 'V') {
      const y = read() + (rel ? cy : 0)
      addLine(cx, y)
      prev = upper
      lastC2 = null
      lastQ = null
    } else if (upper === 'C') {
      const x1 = read() + (rel ? cx : 0)
      const y1 = read() + (rel ? cy : 0)
      const x2 = read() + (rel ? cx : 0)
      const y2 = read() + (rel ? cy : 0)
      const x = read() + (rel ? cx : 0)
      const y = read() + (rel ? cy : 0)
      addCubic([x1, y1], [x2, y2], [x, y])
      prev = upper
      lastC2 = [x2, y2]
      lastQ = null
    } else if (upper === 'S') {
      const c1 = (prev === 'C' || prev === 'S') && lastC2
        ? [2 * cx - lastC2[0], 2 * cy - lastC2[1]]
        : [cx, cy]
      const x2 = read() + (rel ? cx : 0)
      const y2 = read() + (rel ? cy : 0)
      const x = read() + (rel ? cx : 0)
      const y = read() + (rel ? cy : 0)
      addCubic(c1, [x2, y2], [x, y])
      prev = upper
      lastC2 = [x2, y2]
      lastQ = null
    } else if (upper === 'Q') {
      const qx = read() + (rel ? cx : 0)
      const qy = read() + (rel ? cy : 0)
      const x = read() + (rel ? cx : 0)
      const y = read() + (rel ? cy : 0)
      addQuad([qx, qy], [x, y])
      prev = upper
      lastQ = [qx, qy]
      lastC2 = null
    } else if (upper === 'T') {
      const q = (prev === 'Q' || prev === 'T') && lastQ
        ? [2 * cx - lastQ[0], 2 * cy - lastQ[1]]
        : [cx, cy]
      const x = read() + (rel ? cx : 0)
      const y = read() + (rel ? cy : 0)
      addQuad(q, [x, y])
      prev = upper
      lastQ = q
      lastC2 = null
    } else if (upper === 'Z') {
      cx = sx
      cy = sy
      sub = null
      cmd = ''
      prev = upper
      lastC2 = null
      lastQ = null
    } else {
      throw new Error(`Comando SVG no soportado: ${cmd}`)
    }
  }

  const out = []
  for (const sp of subpaths) {
    if (sp.segments.length === 0) {
      out.push(sp.start)
      continue
    }
    const bezier = [sp.start]
    for (const [c1, c2, p] of sp.segments) bezier.push(c1, c2, p)
    out.push(...pointsOnBezierCurves(bezier))
  }
  return out
}

function parseSvg(svg) {
  const strokes = []
  for (const m of svg.matchAll(/<path\b[^>]*\/>/g)) {
    const tag = m[0]
    const id = /(?:^|\s)id="([^"]+)"/.exec(tag)?.[1] ?? ''
    const d = /(?:^|\s)d="([^"]+)"/.exec(tag)?.[1]
    const s = /-s(\d+)(?:[^0-9]|$)/.exec(id)
    if (d && s) strokes.push({ number: Number(s[1]), d })
  }
  return strokes
}

const kana = []
for (const [code, script] of ALL) {
  const svg = await readFile(path.join(IN_DIR, `${code}.svg`), 'utf8')
  const vb = /viewBox="([^"]+)"/.exec(svg)
  const parts = vb ? vb[1].trim().split(/\s+/).map(Number) : [0, 0, 109, 109]
  const w = parts[2] || 109
  const h = parts[3] || 109
  const strokes = []
  for (const { number, d } of parseSvg(svg)) {
    const raw = pointsOnCurve(d)
    const points = resample(raw, SAMPLE_N).map(([x, y]) => [
      Number((x / w).toFixed(4)),
      Number((y / h).toFixed(4)),
    ])
    strokes.push({ number, points })
  }
  if (strokes.length === 0) throw new Error(`Sin trazos para ${code}`)
  kana.push({
    id: String.fromCodePoint(parseInt(code, 16)),
    script,
    strokes: strokes.sort((a, b) => a.number - b.number),
  })
}

await mkdir('src/data/generated', { recursive: true })
await writeFile(OUT_FILE, JSON.stringify({ generatedAt: new Date().toISOString(), kana }, null, 2))
console.log('OK —', kana.length, 'kana escritos en', OUT_FILE)
