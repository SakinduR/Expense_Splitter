import type { Money, Person } from '../types'

interface BalancesViewProps {
  people: Person[]
  balances: Record<string, Money>
}

export function BalancesView({ people, balances }: BalancesViewProps) {
  return (
    <ul>
      {people.map((person) => (
        <li key={person.id}>
          {person.name}: {((balances[person.id] ?? 0) / 100).toFixed(2)}
        </li>
      ))}
    </ul>
  )
}
