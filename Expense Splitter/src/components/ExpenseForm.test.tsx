// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ExpenseForm } from './ExpenseForm'
import type { Expense, Person } from '../types'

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

function submit(label = 'Add expense') {
  fireEvent.click(screen.getByRole('button', { name: label }))
}

function noop() {}

describe('ExpenseForm — add mode', () => {
  it('submits an equal split across all checked participants', () => {
    const onAddExpense = vi.fn()
    render(
      <ExpenseForm
        people={people}
        onAddExpense={onAddExpense}
        onEditExpense={noop}
        onCancelEdit={noop}
      />
    )

    fillAmount('90')
    selectPayer(alice)
    checkParticipant(alice)
    checkParticipant(bob)
    checkParticipant(carol)
    submit()

    expect(onAddExpense).toHaveBeenCalledTimes(1)
    expect(onAddExpense).toHaveBeenCalledWith({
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
    const onAddExpense = vi.fn()
    render(
      <ExpenseForm
        people={people}
        onAddExpense={onAddExpense}
        onEditExpense={noop}
        onCancelEdit={noop}
      />
    )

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

    expect(onAddExpense).toHaveBeenCalledTimes(1)
    expect(onAddExpense).toHaveBeenCalledWith({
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
    const onAddExpense = vi.fn()
    render(
      <ExpenseForm
        people={people}
        onAddExpense={onAddExpense}
        onEditExpense={noop}
        onCancelEdit={noop}
      />
    )

    fillAmount('0')
    selectPayer(alice)
    checkParticipant(alice)
    submit()

    expect(onAddExpense).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Enter an amount greater than 0.')
  })

  it('blocks submit and shows an error when no participants are selected', () => {
    const onAddExpense = vi.fn()
    render(
      <ExpenseForm
        people={people}
        onAddExpense={onAddExpense}
        onEditExpense={noop}
        onCancelEdit={noop}
      />
    )

    fillAmount('50')
    selectPayer(alice)
    submit()

    expect(onAddExpense).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Select at least one participant.')
  })
})

describe('ExpenseForm — edit mode', () => {
  const existingExpense: Expense = {
    id: 'e1',
    description: 'Lunch',
    totalAmountCents: 8000,
    paidBy: bob.id,
    splitType: 'exact',
    splits: [
      { personId: alice.id, amountCents: 5000 },
      { personId: bob.id, amountCents: 3000 },
    ],
    createdAt: '2026-08-01T00:00:00.000Z',
  }

  it('pre-populates fields from the expense being edited', () => {
    render(
      <ExpenseForm
        people={people}
        editingExpense={existingExpense}
        onAddExpense={noop}
        onEditExpense={noop}
        onCancelEdit={noop}
      />
    )

    expect(screen.getByLabelText('Description')).toHaveValue('Lunch')
    expect(screen.getByLabelText('Amount')).toHaveValue('80.00')
    expect(screen.getByLabelText('Paid by')).toHaveValue(bob.id)
    expect(screen.getByRole('checkbox', { name: 'Alice' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Bob' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Carol' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'Exact' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument()
  })

  it('dispatches the edited expense with the original id and createdAt preserved', () => {
    const onEditExpense = vi.fn()
    const onCancelEdit = vi.fn()
    render(
      <ExpenseForm
        people={people}
        editingExpense={existingExpense}
        onAddExpense={noop}
        onEditExpense={onEditExpense}
        onCancelEdit={onCancelEdit}
      />
    )

    fillAmount('120')
    submit('Save changes')

    expect(onEditExpense).toHaveBeenCalledTimes(1)
    expect(onEditExpense).toHaveBeenCalledWith({
      id: 'e1',
      createdAt: '2026-08-01T00:00:00.000Z',
      description: 'Lunch',
      totalAmountCents: 12000,
      paidBy: bob.id,
      splitType: 'exact',
      splits: [
        { personId: alice.id, amountCents: 5000 },
        { personId: bob.id, amountCents: 3000 },
      ],
    })
    expect(onCancelEdit).toHaveBeenCalledTimes(1)
  })

  it('cancels out of edit mode without submitting', () => {
    const onEditExpense = vi.fn()
    const onCancelEdit = vi.fn()
    render(
      <ExpenseForm
        people={people}
        editingExpense={existingExpense}
        onAddExpense={noop}
        onEditExpense={onEditExpense}
        onCancelEdit={onCancelEdit}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onCancelEdit).toHaveBeenCalledTimes(1)
    expect(onEditExpense).not.toHaveBeenCalled()
  })
})
