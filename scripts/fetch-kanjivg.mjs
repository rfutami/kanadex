import { mkdir, writeFile, access, rename } from 'node:fs/promises'
import path from 'node:path'
import { ALL } from './codepoints.mjs'

const OUT_DIR = 'data-source/kanjivg'
const BASE = 'https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji'

async function exists(file) {
  try { await access(file); return true } catch { return false }
}

await mkdir(OUT_DIR, { recursive: true })
for (const [code] of ALL) {
  const file = path.join(OUT_DIR, `${code}.svg`)
  if (await exists(file)) continue
  const url = `${BASE}/${code.padStart(5, '0')}.svg`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`)
  const tmpFile = `${file}.tmp`
  await writeFile(tmpFile, await res.text())
  await rename(tmpFile, file)
  await new Promise((r) => setTimeout(r, 150))
  console.log(`descargado ${code}.svg`)
}
console.log('OK —', ALL.length, 'archivos SVG')
