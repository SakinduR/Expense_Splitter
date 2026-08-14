import type { ExpenseSplit } from '../types'
import { largestRemainderRound } from './rounding'

export function splitEqual(totalCents: number, participantIds: string[]): ExpenseSplit[] {
  const rawShare = totalCents / participantIds.length
  const amounts = largestRemainderRound(
    totalCents,
    participantIds.map(() => rawShare)
  )
  return participantIds.map((personId, i) => ({ personId, amountCents: amounts[i] }))
}

// Pass-through for user-supplied exact amounts — no validation that they sum to the total.
export function splitExact(splits: ExpenseSplit[]): ExpenseSplit[] {
  return splits
}
