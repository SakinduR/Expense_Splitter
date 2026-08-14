import type { Transaction } from '../types'

const EXACT_THRESHOLD = 20

function nonZeroEntries(balances: Record<string, number>): [string, number][] {
  return Object.entries(balances).filter(([, amount]) => amount !== 0)
}

interface ExactResult {
  count: number
  moves: { debtorIndex: number; creditorIndex: number; amount: number }[]
}

// DFS/backtracking that always picks the first unsettled account as a pivot
// and pairs it with every account of opposite sign, zeroing the pivot each
// step. Memoized on the exact remaining-amounts state — the cache key
// doubles as an implicit bitmask, since a zero at position k means account k
// is already settled, and only positions still holding nonzero amounts stay
// "live" for further pairing.
function settleExactCore(amounts: number[]): ExactResult {
  const memo = new Map<string, ExactResult>()

  function dfs(state: number[]): ExactResult {
    let pivot = 0
    while (pivot < state.length && state[pivot] === 0) pivot++
    if (pivot === state.length) return { count: 0, moves: [] }

    const cacheKey = state.join(',')
    const cached = memo.get(cacheKey)
    if (cached) return cached

    let best: ExactResult | null = null
    for (let j = pivot + 1; j < state.length; j++) {
      if (state[j] === 0) continue
      if (state[pivot] > 0 === state[j] > 0) continue // same sign never helps

      // The pivot is always fully absorbed into j — j's sign can flip if it
      // ends up "overpaying" relative to its own original balance, becoming
      // the new proxy for whatever the pivot still needed.
      const amount = Math.abs(state[pivot])
      const next = state.slice()
      next[j] += next[pivot]
      next[pivot] = 0

      const sub = dfs(next)
      if (!best || sub.count + 1 < best.count) {
        const [debtorIndex, creditorIndex] = state[pivot] > 0 ? [j, pivot] : [pivot, j]
        best = { count: sub.count + 1, moves: [{ debtorIndex, creditorIndex, amount }, ...sub.moves] }
      }
    }

    const result = best ?? { count: 0, moves: [] }
    memo.set(cacheKey, result)
    return result
  }

  return dfs(amounts)
}

export function settleUpExact(balances: Record<string, number>): Transaction[] {
  const entries = nonZeroEntries(balances)
  if (entries.length === 0) return []

  const ids = entries.map(([id]) => id)
  const amounts = entries.map(([, amount]) => amount)
  const { moves } = settleExactCore(amounts)

  return moves.map(({ debtorIndex, creditorIndex, amount }) => ({
    from: ids[debtorIndex],
    to: ids[creditorIndex],
    amountCents: amount,
  }))
}

class MaxHeap {
  private items: { id: string; amount: number }[] = []

  get size(): number {
    return this.items.length
  }

  push(item: { id: string; amount: number }): void {
    this.items.push(item)
    let i = this.items.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (this.items[parent].amount >= this.items[i].amount) break
      ;[this.items[parent], this.items[i]] = [this.items[i], this.items[parent]]
      i = parent
    }
  }

  pop(): { id: string; amount: number } {
    const top = this.items[0]
    const last = this.items.pop() as { id: string; amount: number }
    if (this.items.length > 0) {
      this.items[0] = last
      let i = 0
      for (;;) {
        const left = 2 * i + 1
        const right = 2 * i + 2
        let largest = i
        if (left < this.items.length && this.items[left].amount > this.items[largest].amount) largest = left
        if (right < this.items.length && this.items[right].amount > this.items[largest].amount) largest = right
        if (largest === i) break
        ;[this.items[largest], this.items[i]] = [this.items[i], this.items[largest]]
        i = largest
      }
    }
    return top
  }
}

// Greedily matches the largest creditor against the largest debtor, one
// transaction at a time, using a max-heap for each side.
export function settleUpGreedy(balances: Record<string, number>): Transaction[] {
  const entries = nonZeroEntries(balances)

  const creditors = new MaxHeap()
  const debtors = new MaxHeap()
  for (const [id, amount] of entries) {
    if (amount > 0) creditors.push({ id, amount })
    else debtors.push({ id, amount: -amount })
  }

  const transactions: Transaction[] = []
  while (creditors.size > 0 && debtors.size > 0) {
    const creditor = creditors.pop()
    const debtor = debtors.pop()
    const amount = Math.min(creditor.amount, debtor.amount)

    transactions.push({ from: debtor.id, to: creditor.id, amountCents: amount })

    const creditorRemainder = creditor.amount - amount
    const debtorRemainder = debtor.amount - amount
    if (creditorRemainder > 0) creditors.push({ id: creditor.id, amount: creditorRemainder })
    if (debtorRemainder > 0) debtors.push({ id: debtor.id, amount: debtorRemainder })
  }

  return transactions
}

// Exact search finds the minimum possible number of transactions but is
// exponential, so it's only used for small groups; larger groups fall back
// to the greedy heap approach.
export function settleUp(balances: Record<string, number>): Transaction[] {
  const count = nonZeroEntries(balances).length
  return count <= EXACT_THRESHOLD ? settleUpExact(balances) : settleUpGreedy(balances)
}
