import type { Person } from '../types'

interface PeopleListProps {
  people: Person[]
}

export function PeopleList({ people }: PeopleListProps) {
  if (people.length === 0) {
    return <p className="empty-state">No one added yet.</p>
  }

  return (
    <ul className="people-list">
      {people.map((person) => (
        <li key={person.id}>{person.name}</li>
      ))}
    </ul>
  )
}
