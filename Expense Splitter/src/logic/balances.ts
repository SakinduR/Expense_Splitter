import type { Person, Expense } from '../types'

// Recomputes net balance per person from scratch by walking the full expense
// list every time — no incremental updates, so it can never drift out of sync.
export function computeBalances(people: Person[], expenses: Expense[]): Record<string, number> {
  const balances: Record<string, number> = {}
  for (const person of people) balances[person.id] = 0

  for (const expense of expenses) {
    balances[expense.paidBy] = (balances[expense.paidBy] ?? 0) + expense.totalAmountCents
    for (const split of expense.splits) {
      balances[split.personId] = (balances[split.personId] ?? 0) - split.amountCents
    }
  }

  return balances
}
