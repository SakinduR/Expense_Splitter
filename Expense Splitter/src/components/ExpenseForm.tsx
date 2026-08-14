import type { Expense } from '../types'

interface ExpenseFormProps {
  onSubmit: (expense: Expense) => void
}

export function ExpenseForm({ onSubmit: _onSubmit }: ExpenseFormProps) {
  return <form />
}
