import type { Expense, Money } from '../types'
import { toMoney } from '../types'

// Net balance per person: positive means they are owed money, negative means they owe.
export function computeBalances(expenses: Expense[]): Record<string, Money> {
  const balances: Record<string, number> = {}

  for (const expense of expenses) {
    balances[expense.paidBy] = (balances[expense.paidBy] ?? 0) + expense.amount
    for (const share of expense.shares) {
      balances[share.personId] = (balances[share.personId] ?? 0) - share.amount
    }
  }

  const result: Record<string, Money> = {}
  for (const [personId, amount] of Object.entries(balances)) {
    result[personId] = toMoney(amount)
  }
  return result
}
