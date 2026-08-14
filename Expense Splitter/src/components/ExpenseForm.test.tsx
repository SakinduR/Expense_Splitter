// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ExpenseForm } from './ExpenseForm'
import type { Person } from '../types'

afterEach(cleanup)

const alice: Person = { id: 'alice', name: 'Alice' }
const bob: Person = { id: 'bob', name: 'Bob' }
const carol: Person = { id: 'carol', name: 'Carol' }
const people: Person[] = [alice, bob, carol]

function fillAmount(value: string) {
  fireEvent.change(screen.getByLabelText('Amount'), { target: { value } })
}

function selectPayer(person: Person) {
  fireEvent.change(screen.getByLabelText('Paid by'), { target: { value: person.id } })
}

function checkParticipant(person: Person) {
  fireEvent.click(screen.getByRole('checkbox', { name: person.name }))
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Add expense' }))
}

describe('ExpenseForm', () => {
  it('submits an equal split across all checked participants', () => {
    const onSubmit = vi.fn()
    render(<ExpenseForm people={people} onSubmit={onSubmit} />)

    fillAmount('90')
    selectPayer(alice)
    checkParticipant(alice)
    checkParticipant(bob)
    checkParticipant(carol)
    submit()

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({
      description: '',
      totalAmountCents: 9000,
      paidBy: alice.id,
      splitType: 'equal',
      splits: [
        { personId: alice.id, amountCents: 3000 },
        { personId: bob.id, amountCents: 3000 },
        { personId: carol.id, amountCents: 3000 },
      ],
    })

    // form resets after a successful submit
    expect(screen.getByLabelText('Amount')).toHaveValue('')
  })

  it('submits an exact split for only the checked subset of participants', () => {
    const onSubmit = vi.fn()
    render(<ExpenseForm people={people} onSubmit={onSubmit} />)

    fillAmount('100')
    selectPayer(bob)
    checkParticipant(alice)
    checkParticipant(bob)
    // Carol is intentionally left unchecked.

    fireEvent.click(screen.getByRole('radio', { name: 'Exact' }))

    const exactInputs = screen.getAllByPlaceholderText('0.00')
    // First "0.00" input is the total Amount field; the rest are per-participant.
    const [, aliceExact, bobExact] = exactInputs
    fireEvent.change(aliceExact, { target: { value: '30' } })
    fireEvent.change(bobExact, { target: { value: '70' } })

    submit()

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({
      description: '',
      totalAmountCents: 10000,
      paidBy: bob.id,
      splitType: 'exact',
      splits: [
        { personId: alice.id, amountCents: 3000 },
        { personId: bob.id, amountCents: 7000 },
      ],
    })
  })

  it('blocks submit and shows an error when the amount is invalid', () => {
    const onSubmit = vi.fn()
    render(<ExpenseForm people={people} onSubmit={onSubmit} />)

    fillAmount('0')
    selectPayer(alice)
    checkParticipant(alice)
    submit()

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Enter an amount greater than 0.')
  })

  it('blocks submit and shows an error when no participants are selected', () => {
    const onSubmit = vi.fn()
    render(<ExpenseForm people={people} onSubmit={onSubmit} />)

    fillAmount('50')
    selectPayer(alice)
    submit()

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Select at least one participant.')
  })
})
