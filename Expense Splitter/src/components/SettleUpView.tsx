import type { Person, Transaction } from '../types'

interface SettleUpViewProps {
  people: Person[]
  transactions: Transaction[]
}

export function SettleUpView({ people, transactions }: SettleUpViewProps) {
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? id

  return (
    <ul>
      {transactions.map((txn, i) => (
        <li key={i}>
          {nameOf(txn.from)} pays {nameOf(txn.to)} {(txn.amountCents / 100).toFixed(2)}
        </li>
      ))}
    </ul>
  )
}
