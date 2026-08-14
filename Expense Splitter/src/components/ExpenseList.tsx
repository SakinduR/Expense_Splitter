import type { Expense } from '../types'

interface ExpenseListProps {
  expenses: Expense[]
}

export function ExpenseList({ expenses }: ExpenseListProps) {
  return (
    <ul>
      {expenses.map((expense) => (
        <li key={expense.id}>{expense.description}</li>
      ))}
    </ul>
  )
}
