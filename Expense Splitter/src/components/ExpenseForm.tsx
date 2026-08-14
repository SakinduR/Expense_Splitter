import type { Expense } from '../types'

interface ExpenseFormProps {
  onSubmit: (expense: Omit<Expense, 'id' | 'createdAt'>) => void
}

export function ExpenseForm({ onSubmit: _onSubmit }: ExpenseFormProps) {
  return <form />
}
