import type { Person } from '../types'

interface BalancesViewProps {
  people: Person[]
  balances: Record<string, number>
}

export function BalancesView({ people, balances }: BalancesViewProps) {
  if (people.length === 0) {
    return <p className="empty-state">Add people to see balances.</p>
  }

  return (
    <ul className="balances-list">
      {people.map((person) => {
        const amountCents = balances[person.id] ?? 0
        const rupees = (Math.abs(amountCents) / 100).toFixed(2)
        const statusClass =
          amountCents > 0 ? 'balance-positive' : amountCents < 0 ? 'balance-negative' : 'balance-zero'
        const status =
          amountCents > 0 ? `is owed Rs. ${rupees}` : amountCents < 0 ? `owes Rs. ${rupees}` : 'settled up'

        return (
          <li key={person.id}>
            <span>{person.name}</span>
            <span className={statusClass}>{status}</span>
          </li>
        )
      })}
    </ul>
  )
}
