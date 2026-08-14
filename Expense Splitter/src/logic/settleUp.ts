import type { Money } from '../types'
import { toMoney } from '../types'

export interface Transaction {
  from: string
  to: string
  amount: Money
}

const EXACT_SEARCH_LIMIT = 8

// Finds a minimal set of transactions that settles all balances to zero.
// Uses exhaustive DFS for small groups (fewest transactions), and falls
// back to a greedy largest-debtor/largest-creditor match for larger ones.
export function settleUp(balances: Record<string, Money>): Transaction[] {
  const entries = Object.entries(balances).filter(([, amount]) => amount !== 0)
  if (entries.length === 0) return []

  if (entries.length <= EXACT_SEARCH_LIMIT) {
    return settleExact(entries)
  }
  return settleGreedy(entries)
}

function settleExact(entries: [string, Money][]): Transaction[] {
  let best: Transaction[] | null = null

  function dfs(remaining: [string, Money][], txns: Transaction[]) {
    if (best && txns.length >= best.length) return

    const active = remaining.filter(([, amount]) => amount !== 0)
    if (active.length === 0) {
      best = txns
      return
    }

    const [debtorId, debtorAmount] = active.reduce((min, cur) =>
      cur[1] < min[1] ? cur : min
    )

    for (const [creditorId, creditorAmount] of active) {
      if (creditorId === debtorId || creditorAmount <= 0) continue

      const amount = toMoney(Math.min(-debtorAmount, creditorAmount))
      const next = active.map(([id, amount0]): [string, Money] => {
        if (id === debtorId) return [id, toMoney(amount0 + amount)]
        if (id === creditorId) return [id, toMoney(amount0 - amount)]
        return [id, amount0]
      })

      dfs(next, [...txns, { from: debtorId, to: creditorId, amount }])
    }
  }

  dfs(entries, [])
  return best ?? []
}

function settleGreedy(entries: [string, Money][]): Transaction[] {
  const debtors = entries.filter(([, a]) => a < 0).map(([id, a]) => [id, -a] as [string, number])
  const creditors = entries.filter(([, a]) => a > 0).map(([id, a]) => [id, a] as [string, number])

  debtors.sort((a, b) => b[1] - a[1])
  creditors.sort((a, b) => b[1] - a[1])

  const transactions: Transaction[] = []
  let i = 0
  let j = 0

  while (i < debtors.length && j < creditors.length) {
    const [debtorId, debtAmount] = debtors[i]
    const [creditorId, creditAmount] = creditors[j]
    const amount = Math.min(debtAmount, creditAmount)

    transactions.push({ from: debtorId, to: creditorId, amount: toMoney(amount) })

    debtors[i][1] -= amount
    creditors[j][1] -= amount

    if (debtors[i][1] === 0) i += 1
    if (creditors[j][1] === 0) j += 1
  }

  return transactions
}
