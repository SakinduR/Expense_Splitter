import { useEffect, useMemo, useReducer } from 'react'
import type { Expense } from './types'
import { loadState, saveState, type AppState } from './storage'
import { computeBalances } from './logic/balances'
import { settleUp } from './logic/settleUp'

export type AppAction =
  | { type: 'ADD_PERSON'; name: string }
  | { type: 'ADD_EXPENSE'; expense: Omit<Expense, 'id' | 'createdAt'> }
  | { type: 'EDIT_EXPENSE'; expense: Expense }
  | { type: 'DELETE_EXPENSE'; id: string }

function generateId(): string {
  return crypto.randomUUID()
}

// Duplicate names are rejected case-insensitively — "Bob" and "bob" are the
// same person, since casing typos are the common real-world source of dupes.
export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'ADD_PERSON': {
      const name = action.name.trim()
      if (!name) return state

      const alreadyExists = state.people.some(
        (person) => person.name.toLowerCase() === name.toLowerCase()
      )
      if (alreadyExists) return state

      return { ...state, people: [...state.people, { id: generateId(), name }] }
    }

    case 'ADD_EXPENSE': {
      const expense: Expense = {
        ...action.expense,
        id: generateId(),
        createdAt: new Date().toISOString(),
      }
      return { ...state, expenses: [...state.expenses, expense] }
    }

    case 'EDIT_EXPENSE': {
      return {
        ...state,
        expenses: state.expenses.map((expense) =>
          expense.id === action.expense.id ? action.expense : expense
        ),
      }
    }

    case 'DELETE_EXPENSE': {
      return { ...state, expenses: state.expenses.filter((expense) => expense.id !== action.id) }
    }

    default:
      return state
  }
}

export function useAppState() {
  const [state, dispatch] = useReducer(appReducer, undefined, loadState)

  // Balances and settle-up transactions are always derived fresh from
  // people + expenses — never stored in the reducer state or localStorage.
  const balances = useMemo(
    () => computeBalances(state.people, state.expenses),
    [state.people, state.expenses]
  )
  const transactions = useMemo(() => settleUp(balances), [balances])

  useEffect(() => {
    saveState(state)
  }, [state])

  return {
    people: state.people,
    expenses: state.expenses,
    balances,
    transactions,
    addPerson: (name: string) => dispatch({ type: 'ADD_PERSON', name }),
    addExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) =>
      dispatch({ type: 'ADD_EXPENSE', expense }),
    editExpense: (expense: Expense) => dispatch({ type: 'EDIT_EXPENSE', expense }),
    deleteExpense: (id: string) => dispatch({ type: 'DELETE_EXPENSE', id }),
    dispatch,
  }
}
