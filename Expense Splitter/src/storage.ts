import type { Expense, Person } from './types'

const STORAGE_KEY = 'expense-splitter-state'

export interface AppState {
  people: Person[]
  expenses: Expense[]
}

function defaultState(): AppState {
  return { people: [], expenses: [] }
}

export function loadState(): AppState {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return defaultState()
  try {
    return JSON.parse(raw) as AppState
  } catch {
    return defaultState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}
