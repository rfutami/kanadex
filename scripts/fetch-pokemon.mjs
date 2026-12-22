import { mkdir, writeFile, readFile, access, rename } from 'node:fs/promises'
import path from 'node:path'

const CACHE_DIR = 'data-source/pokeapi'
const BASE = 'https://pokeapi.co/api/v2'
const LIMIT = 151

async function exists(file) {
  try { await access(file); return true } catch { return false }
}

async function getJson(url, cacheFile) {
  if (await exists(cacheFile)) return JSON.parse(await readFile(cacheFile, 'utf8'))
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`)
  const data = await res.json()
  await mkdir(path.dirname(cacheFile), { recursive: true })
  const tmpFile = `${cacheFile}.tmp`
  await writeFile(tmpFile, JSON.stringify(data))
  await rename(tmpFile, cacheFile)
  await new Promise((r) => setTimeout(r, 150))
  return data
}

const list = await getJson(`${BASE}/pokemon-species?limit=${LIMIT}&offset=0`, path.join(CACHE_DIR, 'species-list.json'))
for (const item of list.results) {
  await getJson(item.url, path.join(CACHE_DIR, `${item.name}.json`))
  console.log(`cacheado ${item.name}`)
}
console.log('OK —', list.results.length, 'species en caché')
