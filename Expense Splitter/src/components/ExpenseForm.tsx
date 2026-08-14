import { useEffect, useState } from 'react'
import type { Expense, ExpenseSplit, Person, SplitType } from '../types'
import { splitEqual, splitExact } from '../logic/splits'

interface ExpenseFormProps {
  people: Person[]
  editingExpense?: Expense | null
  onAddExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => void
  onEditExpense: (expense: Expense) => void
  onCancelEdit: () => void
}

// Rupee text input -> integer cents. This is unit conversion, not split
// math, so it stays here rather than in logic/splits.ts.
function toCents(rupees: string): number {
  return Math.round(parseFloat(rupees) * 100)
}

function toRupeesInput(cents: number): string {
  return (cents / 100).toFixed(2)
}

export function ExpenseForm({
  people,
  editingExpense = null,
  onAddExpense,
  onEditExpense,
  onCancelEdit,
}: ExpenseFormProps) {
  const [description, setDescription] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [payerId, setPayerId] = useState('')
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set())
  const [splitType, setSplitType] = useState<SplitType>('equal')
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  const participants = people.filter((person) => checkedIds.has(person.id))

  function clearFields() {
    setDescription('')
    setAmountInput('')
    setPayerId('')
    setCheckedIds(new Set())
    setSplitType('equal')
    setExactAmounts({})
    setError(null)
  }

  // Re-populate the form whenever the expense to edit changes, and clear it
  // back to "add new" defaults when leaving edit mode (editingExpense: null).
  useEffect(() => {
    if (editingExpense) {
      setDescription(editingExpense.description)
      setAmountInput(toRupeesInput(editingExpense.totalAmountCents))
      setPayerId(editingExpense.paidBy)
      setCheckedIds(new Set(editingExpense.splits.map((split) => split.personId)))
      setSplitType(editingExpense.splitType)
      setExactAmounts(
        Object.fromEntries(
          editingExpense.splits.map((split) => [split.personId, toRupeesInput(split.amountCents)])
        )
      )
      setError(null)
    } else {
      clearFields()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingExpense])

  function toggleParticipant(personId: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev)
      if (next.has(personId)) next.delete(personId)
      else next.add(personId)
      return next
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const amountValue = parseFloat(amountInput)
    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      setError('Enter an amount greater than 0.')
      return
    }

    if (participants.length === 0) {
      setError('Select at least one participant.')
      return
    }

    if (!payerId) {
      setError('Select who paid.')
      return
    }

    const totalAmountCents = toCents(amountInput)
    const participantIds = participants.map((person) => person.id)

    const splits: ExpenseSplit[] =
      splitType === 'equal'
        ? splitEqual(totalAmountCents, participantIds)
        : splitExact(
            participantIds.map((personId) => ({
              personId,
              amountCents: toCents(exactAmounts[personId] ?? '0'),
            }))
          )

    const expenseFields = {
      description: description.trim(),
      totalAmountCents,
      // Decision: the payer does NOT need to be a participant — e.g. a
      // parent covers a group dinner without eating themselves.
      paidBy: payerId,
      splitType,
      splits,
    }

    if (editingExpense) {
      onEditExpense({ ...editingExpense, ...expenseFields })
      onCancelEdit()
    } else {
      onAddExpense(expenseFields)
      clearFields()
    }
  }

  if (people.length === 0) {
    return <p className="empty-state">Add people above before logging an expense.</p>
  }

  return (
    <form className="expense-form" onSubmit={handleSubmit}>
      <label>
        Description
        <input value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>

      <label>
        Amount
        <input
          type="text"
          inputMode="decimal"
          value={amountInput}
          onChange={(e) => setAmountInput(e.target.value)}
          placeholder="0.00"
        />
      </label>

      <label>
        Paid by
        <select value={payerId} onChange={(e) => setPayerId(e.target.value)}>
          <option value="">Select payer</option>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend>Participants</legend>
        <div className="checkbox-group">
          {people.map((person) => (
            <label key={person.id} className="option-label">
              <input
                type="checkbox"
                checked={checkedIds.has(person.id)}
                onChange={() => toggleParticipant(person.id)}
              />
              {person.name}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Split</legend>
        <div className="radio-group">
          <label className="option-label">
            <input
              type="radio"
              name="splitType"
              value="equal"
              checked={splitType === 'equal'}
              onChange={() => setSplitType('equal')}
            />
            Equal
          </label>
          <label className="option-label">
            <input
              type="radio"
              name="splitType"
              value="exact"
              checked={splitType === 'exact'}
              onChange={() => setSplitType('exact')}
            />
            Exact
          </label>
        </div>
      </fieldset>

      {splitType === 'exact' && (
        <fieldset>
          <legend>Exact amounts</legend>
          <div className="exact-amounts">
            {participants.map((person) => (
              <label key={person.id} className="exact-amount-row">
                {person.name}
                <input
                  type="text"
                  inputMode="decimal"
                  value={exactAmounts[person.id] ?? ''}
                  onChange={(e) =>
                    setExactAmounts((prev) => ({ ...prev, [person.id]: e.target.value }))
                  }
                  placeholder="0.00"
                />
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}

      <div className="form-actions">
        <button type="submit">{editingExpense ? 'Save changes' : 'Add expense'}</button>
        {editingExpense && (
          <button type="button" onClick={onCancelEdit}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
