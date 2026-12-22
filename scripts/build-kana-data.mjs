import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pointsOnBezierCurves } from 'points-on-curve'
import { ALL } from './codepoints.mjs'

const IN_DIR = 'data-source/kanjivg'
const OUT_FILE = 'src/data/generated/kana-data.json'
export const SAMPLE_N = 60

export function resample(points, n) {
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

function tokenizePath(d) {
  if (typeof d !== 'string' || d.trim() === '') {
    throw new Error('Path SVG inválido: se esperaba una cadena no vacía')
  }
  const tokens = []
  let pos = 0
  while (pos < d.length) {
    while (pos < d.length && (/\s/.test(d[pos]) || d[pos] === ',')) pos++
    if (pos >= d.length) break
    const rest = d.slice(pos)
    const num = /^[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/.exec(rest)
    if (num) {
      const next = rest[num[0].length]
      if (next && /[eE]/.test(next)) {
        throw new Error(`Número malformado en path SVG: "${rest.slice(0, num[0].length + 1)}"`)
      }
      tokens.push(num[0])
      pos += num[0].length
      continue
    }
    const cmd = /^[a-zA-Z]/.exec(rest)
    if (cmd) {
      tokens.push(cmd[0])
      pos += cmd[0].length
      continue
    }
    throw new Error(`Path SVG inválido cerca de "${rest.slice(0, 20)}"`)
  }
  if (tokens.length === 0) throw new Error('Path SVG inválido: sin tokens')
  return tokens
}

export function pointsOnCurve(d) {
  const tokens = tokenizePath(d)
  const subpaths = []
  let sub = null
  let cx = 0, cy = 0, sx = 0, sy = 0
  let prev = ''
  let lastC2 = null
  let lastQ = null
  let cmd = ''
  let i = 0

  const isCmd = (t) => /^[a-zA-Z]$/.test(t)
  const read = () => {
    const token = tokens[i]
    if (token === undefined || isCmd(token)) {
      throw new Error(`Número esperado en path SVG: ${d}`)
    }
    const value = Number(token)
    if (!Number.isFinite(value)) {
      throw new Error(`Número inválido "${token}" en path SVG`)
    }
    i++
    return value
  }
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
      if (subpaths.length > 0) {
        throw new Error('Múltiples subpaths M no soportados en un mismo trazo')
      }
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
      if (sub && (cx !== sx || cy !== sy)) {
        addLine(sx, sy)
      } else {
        cx = sx
        cy = sy
      }
      sub = null
      cmd = ''
      prev = upper
      lastC2 = null
      lastQ = null
    } else {
      throw new Error(`Comando SVG no soportado: ${cmd}`)
    }
  }

  if (subpaths.length === 0) {
    throw new Error(`Path SVG inválido sin comando M: ${d}`)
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

export function parseSvg(svg) {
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

export function validateKana(kana) {
  if (!Array.isArray(kana)) {
    throw new Error('Los datos de kana deben ser un array')
  }
  for (const entry of kana) {
    if (!entry || typeof entry !== 'object') {
      throw new Error('Entrada de kana inválida')
    }
    const { id, script, strokes } = entry
    if (typeof id !== 'string' || [...id].length !== 1) {
      throw new Error(`Kana id inválido: ${JSON.stringify(id)}`)
    }
    if (script !== 'hiragana' && script !== 'katakana') {
      throw new Error(`Script inválido para ${id}: ${JSON.stringify(script)}`)
    }
    if (!Array.isArray(strokes) || strokes.length < 1) {
      throw new Error(`El kana ${id} debe tener al menos un trazo`)
    }
    const seen = new Set()
    for (const stroke of strokes) {
      if (!stroke || typeof stroke !== 'object') {
        throw new Error(`Trazo inválido en ${id}`)
      }
      const { number, points } = stroke
      if (!Number.isInteger(number) || number < 1) {
        throw new Error(`Número de trazo inválido en ${id}: ${JSON.stringify(number)}`)
      }
      if (seen.has(number)) {
        throw new Error(`Trazo duplicado ${number} en ${id}`)
      }
      seen.add(number)
      if (!Array.isArray(points) || points.length !== SAMPLE_N) {
        throw new Error(`El trazo ${number} de ${id} tiene ${Array.isArray(points) ? points.length : 'sin'} puntos; se esperaban ${SAMPLE_N}`)
      }
      for (const p of points) {
        if (!Array.isArray(p) || p.length !== 2) {
          throw new Error(`Punto inválido en trazo ${number} de ${id}`)
        }
        const [x, y] = p
        for (const value of [x, y]) {
          if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
            throw new Error(`Coordenada inválida (${JSON.stringify(x)}, ${JSON.stringify(y)}) en trazo ${number} de ${id}`)
          }
        }
      }
    }
    const numbers = [...seen].sort((a, b) => a - b)
    for (let k = 0; k < numbers.length; k++) {
      if (numbers[k] !== k + 1) {
        throw new Error(`Números de trazo no contiguos en ${id}: se esperaba ${k + 1} y se encontró ${numbers[k]}`)
      }
    }
  }
  return kana
}

export async function buildKanaData() {
  const kana = []
  for (const [code, script] of ALL) {
    const svg = await readFile(path.join(IN_DIR, `${code}.svg`), 'utf8')
    const vb = /viewBox="([^"]+)"/.exec(svg)
    const parts = vb ? vb[1].trim().split(/\s+/).map(Number) : [0, 0, 109, 109]
    if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
      throw new Error(`viewBox inválido en ${code}.svg`)
    }
    const [minX, minY, vbW, vbH] = parts
    const w = vbW || 109
    const h = vbH || 109
    const strokes = []
    for (const { number, d } of parseSvg(svg)) {
      const raw = pointsOnCurve(d)
      const points = resample(raw, SAMPLE_N).map(([x, y]) => [
        Number(((x - minX) / w).toFixed(4)),
        Number(((y - minY) / h).toFixed(4)),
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
  validateKana(kana)
  await mkdir('src/data/generated', { recursive: true })
  await writeFile(OUT_FILE, JSON.stringify({ generatedAt: new Date().toISOString(), kana }, null, 2))
  console.log('OK —', kana.length, 'kana escritos en', OUT_FILE)
  return kana
}

const isMain = process.argv[1] !== undefined
  && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isMain) {
  await buildKanaData()
}
