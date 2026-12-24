export function pickNextIndex(len: number, prev: number | null): number {
  if (len <= 1) return 0
  if (prev === null) return Math.floor(Math.random() * len)
  const r = Math.floor(Math.random() * (len - 1))
  return r >= prev ? r + 1 : r
}
