import type { Expense, Person } from '../types'

interface ExpenseListProps {
  people: Person[]
  expenses: Expense[]
  onEdit: (expense: Expense) => void
  onDelete: (id: string) => void
}

export function ExpenseList({ people, expenses, onEdit, onDelete }: ExpenseListProps) {
  const nameOf = (id: string) => people.find((person) => person.id === id)?.name ?? id

  function handleDelete(expense: Expense) {
    const label = expense.description || 'this expense'
    if (window.confirm(`Delete "${label}"? This can't be undone.`)) {
      onDelete(expense.id)
    }
  }

  if (expenses.length === 0) {
    return <p className="empty-state">No expenses yet — add one below.</p>
  }

  return (
    <ul className="expense-list">
      {expenses.map((expense) => (
        <li key={expense.id} className="expense-row">
          <div className="expense-main">
            <span className="expense-title">
              {expense.description || '(no description)'} — Rs.{' '}
              {(expense.totalAmountCents / 100).toFixed(2)}
            </span>
            <span className="expense-meta">
              Paid by {nameOf(expense.paidBy)} · {expense.splitType} split between{' '}
              {expense.splits.map((split) => nameOf(split.personId)).join(', ')}
            </span>
          </div>
          <div className="expense-actions">
            <button type="button" onClick={() => onEdit(expense)}>
              Edit
            </button>
            <button type="button" className="delete-button" onClick={() => handleDelete(expense)}>
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
