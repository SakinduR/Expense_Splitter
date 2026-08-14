import type { Money } from '../types'
import { toMoney } from '../types'

// Distributes `total` across `weights` proportionally, using the largest
// remainder method so the parts always sum exactly back to `total`.
export function splitByLargestRemainder(total: Money, weights: number[]): Money[] {
  const weightSum = weights.reduce((a, b) => a + b, 0)
  if (weightSum === 0) return weights.map(() => toMoney(0))

  const raw = weights.map((w) => (total * w) / weightSum)
  const floors = raw.map((r) => Math.floor(r))
  let remainder = total - floors.reduce((a, b) => a + b, 0)

  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac)

  const result = [...floors]
  for (const { i } of order) {
    if (remainder <= 0) break
    result[i] += 1
    remainder -= 1
  }

  return result.map(toMoney)
}
