import type { KanaError, StrokeResult } from './types'

export function checkStrokeCount(got: number, expected: number): KanaError | null {
  if (got === expected) return null
  return {
    type: 'stroke-count',
    message: `Esperaba ${expected} trazos, dibujaste ${got}`,
  }
}

export function checkBrokenStroke(got: number, expected: number): KanaError | null {
  if (got <= expected) return null
  return {
    type: 'broken-stroke',
    message: `Dibujaste ${got} trazos y se esperaban ${expected}: ¿algún trazo partido en dos?`,
  }
}

export function checkOrder(results: StrokeResult[]): KanaError | null {
  if (results.some((r) => !r.orderOk)) {
    return { type: 'order', message: 'El orden de los trazos no es correcto' }
  }
  return null
}

export function orderComponent(results: StrokeResult[]): number {
  if (results.length === 0) return 0
  const ok = results.filter((r) => r.orderOk).length
  return (ok / results.length) * 100
}
