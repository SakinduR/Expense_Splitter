import { beforeEach, describe, expect, it } from 'vitest'
import { appReducer } from './useAppState'
import { loadState, saveState, type AppState } from './storage'
import { computeBalances } from './logic/balances'

class MemoryStorage implements Storage {
  private store = new Map<string, string>()

  get length(): number {
    return this.store.size
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value)
  }

  removeItem(key: string): void {
    this.store.delete(key)
  }

  clear(): void {
    this.store.clear()
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null
  }
}

beforeEach(() => {
  globalThis.localStorage = new MemoryStorage()
})

const emptyState: AppState = { people: [], expenses: [] }

describe('appReducer — ADD_PERSON', () => {
  it('adds a person with a generated id', () => {
    const state = appReducer(emptyState, { type: 'ADD_PERSON', name: 'Alice' })
    expect(state.people).toHaveLength(1)
    expect(state.people[0].name).toBe('Alice')
    expect(state.people[0].id).toBeTruthy()
  })

  it('rejects empty or whitespace-only names', () => {
    expect(appReducer(emptyState, { type: 'ADD_PERSON', name: '' })).toBe(emptyState)
    expect(appReducer(emptyState, { type: 'ADD_PERSON', name: '   ' })).toBe(emptyState)
  })

  it('rejects duplicate names case-insensitively', () => {
    const withAlice = appReducer(emptyState, { type: 'ADD_PERSON', name: 'Alice' })
    const withDuplicate = appReducer(withAlice, { type: 'ADD_PERSON', name: 'alice' })
    expect(withDuplicate).toBe(withAlice)
    expect(withDuplicate.people).toHaveLength(1)
  })
})

describe('appReducer — expenses', () => {
  function seedPeople(): AppState {
    let state = emptyState
    state = appReducer(state, { type: 'ADD_PERSON', name: 'Alice' })
    state = appReducer(state, { type: 'ADD_PERSON', name: 'Bob' })
    return state
  }

  it('adding an expense updates balances correctly', () => {
    const seeded = seedPeople()
    const [alice, bob] = seeded.people

    const withExpense = appReducer(seeded, {
      type: 'ADD_EXPENSE',
      expense: {
        description: 'Lunch',
        totalAmountCents: 2000,
        paidBy: alice.id,
        splitType: 'equal',
        splits: [
          { personId: alice.id, amountCents: 1000 },
          { personId: bob.id, amountCents: 1000 },
        ],
      },
    })

    const balances = computeBalances(withExpense.people, withExpense.expenses)
    expect(balances[alice.id]).toBe(1000)
    expect(balances[bob.id]).toBe(-1000)
  })

  it('editing an expense recalculates balances from scratch, not incrementally', () => {
    const seeded = seedPeople()
    const [alice, bob] = seeded.people

    const withExpense = appReducer(seeded, {
      type: 'ADD_EXPENSE',
      expense: {
        description: 'Lunch',
        totalAmountCents: 2000,
        paidBy: alice.id,
        splitType: 'equal',
        splits: [
          { personId: alice.id, amountCents: 1000 },
          { personId: bob.id, amountCents: 1000 },
        ],
      },
    })

    const expenseId = withExpense.expenses[0].id
    const balancesBeforeEdit = computeBalances(withExpense.people, withExpense.expenses)
    expect(balancesBeforeEdit[bob.id]).toBe(-1000)

    // Completely different split — a naive incremental update (diffing old vs
    // new amounts) would get this wrong; a from-scratch recompute won't.
    const edited = appReducer(withExpense, {
      type: 'EDIT_EXPENSE',
      expense: {
        ...withExpense.expenses[0],
        totalAmountCents: 3000,
        splitType: 'exact',
        splits: [
          { personId: alice.id, amountCents: 500 },
          { personId: bob.id, amountCents: 2500 },
        ],
      },
    })

    expect(edited.expenses).toHaveLength(1)
    expect(edited.expenses[0].id).toBe(expenseId)

    const balancesAfterEdit = computeBalances(edited.people, edited.expenses)
    expect(balancesAfterEdit[alice.id]).toBe(2500) // paid 3000, owes 500
    expect(balancesAfterEdit[bob.id]).toBe(-2500)
  })

  it('deletes an expense by id', () => {
    const seeded = seedPeople()
    const [alice, bob] = seeded.people

    const withExpense = appReducer(seeded, {
      type: 'ADD_EXPENSE',
      expense: {
        description: 'Lunch',
        totalAmountCents: 2000,
        paidBy: alice.id,
        splitType: 'equal',
        splits: [
          { personId: alice.id, amountCents: 1000 },
          { personId: bob.id, amountCents: 1000 },
        ],
      },
    })

    const expenseId = withExpense.expenses[0].id
    const afterDelete = appReducer(withExpense, { type: 'DELETE_EXPENSE', id: expenseId })

    expect(afterDelete.expenses).toHaveLength(0)
    const balances = computeBalances(afterDelete.people, afterDelete.expenses)
    expect(balances[alice.id]).toBe(0)
    expect(balances[bob.id]).toBe(0)
  })
})

describe('persistence across a simulated reload', () => {
  it('round-trips through save/load as state evolves', () => {
    let state = loadState()
    expect(state).toEqual(emptyState)

    state = appReducer(state, { type: 'ADD_PERSON', name: 'Alice' })
    state = appReducer(state, { type: 'ADD_PERSON', name: 'Bob' })
    saveState(state)

    // Simulate a page reload: a fresh loadState() call must see what was saved.
    const reloaded = loadState()
    expect(reloaded).toEqual(state)

    const withExpense = appReducer(reloaded, {
      type: 'ADD_EXPENSE',
      expense: {
        description: 'Groceries',
        totalAmountCents: 1500,
        paidBy: reloaded.people[0].id,
        splitType: 'equal',
        splits: [
          { personId: reloaded.people[0].id, amountCents: 750 },
          { personId: reloaded.people[1].id, amountCents: 750 },
        ],
      },
    })
    saveState(withExpense)

    const reloadedAgain = loadState()
    expect(reloadedAgain).toEqual(withExpense)
    expect(reloadedAgain.expenses).toHaveLength(1)
  })
})
