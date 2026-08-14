// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SettleUpView } from './SettleUpView'
import type { Person, Transaction } from '../types'

afterEach(cleanup)

const alice: Person = { id: 'alice', name: 'Alice' }
const bob: Person = { id: 'bob', name: 'Bob' }
const people: Person[] = [alice, bob]

describe('SettleUpView', () => {
  it('shows a friendly message when there is nothing to settle', () => {
    render(<SettleUpView people={people} transactions={[]} onSettle={vi.fn()} />)
    expect(screen.getByText("Everyone's settled up!")).toBeInTheDocument()
  })

  it('records a Settle click as an expense that cancels the debt', () => {
    const onSettle = vi.fn()
    const transactions: Transaction[] = [{ from: bob.id, to: alice.id, amountCents: 4500 }]
    render(<SettleUpView people={people} transactions={transactions} onSettle={onSettle} />)

    fireEvent.click(screen.getByRole('button', { name: 'Settle' }))

    expect(onSettle).toHaveBeenCalledTimes(1)
    expect(onSettle).toHaveBeenCalledWith({
      description: 'Bob paid Alice',
      totalAmountCents: 4500,
      paidBy: bob.id,
      splitType: 'exact',
      splits: [{ personId: alice.id, amountCents: 4500 }],
    })
  })
})
