import type { Expense, Person, Transaction } from '../types'

interface SettleUpViewProps {
  people: Person[]
  transactions: Transaction[]
  onSettle: (expense: Omit<Expense, 'id' | 'createdAt'>) => void
}

export function SettleUpView({ people, transactions, onSettle }: SettleUpViewProps) {
  const nameOf = (id: string) => people.find((person) => person.id === id)?.name ?? id

  if (transactions.length === 0) {
    return <p className="settled-message">Everyone's settled up!</p>
  }

  function handleSettle(txn: Transaction) {
    // Recorded as a real expense so it's visible/editable in history and
    // folds into computeBalances like anything else: the payer's balance
    // moves up by the amount (debt reduced), the payee's moves down by the
    // same amount (what they're owed reduced) — exactly cancelling the debt.
    onSettle({
      description: `${nameOf(txn.from)} paid ${nameOf(txn.to)}`,
      totalAmountCents: txn.amountCents,
      paidBy: txn.from,
      splitType: 'exact',
      splits: [{ personId: txn.to, amountCents: txn.amountCents }],
    })
  }

  return (
    <ul className="settle-up-list">
      {transactions.map((txn, i) => (
        <li key={i}>
          <span>
            {nameOf(txn.from)} pays {nameOf(txn.to)}: Rs. {(txn.amountCents / 100).toFixed(2)}
          </span>
          <button type="button" className="settle-button" onClick={() => handleSettle(txn)}>
            Settle
          </button>
        </li>
      ))}
    </ul>
  )
}
