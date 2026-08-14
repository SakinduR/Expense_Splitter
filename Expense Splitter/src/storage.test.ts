import { beforeEach, describe, expect, it } from 'vitest'
import { loadState, saveState, type AppState } from './storage'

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

describe('storage', () => {
  it('returns the default empty state when nothing is stored', () => {
    expect(loadState()).toEqual({ people: [], expenses: [] })
  })

  it('returns the default empty state when stored data is corrupt', () => {
    localStorage.setItem('expense-splitter-state', '{not valid json')
    expect(loadState()).toEqual({ people: [], expenses: [] })
  })

  it('round-trips a saved state through loadState', () => {
    const state: AppState = {
      people: [{ id: 'alice', name: 'Alice' }],
      expenses: [
        {
          id: 'e1',
          description: 'Dinner',
          totalAmountCents: 1000,
          paidBy: 'alice',
          splitType: 'equal',
          splits: [{ personId: 'alice', amountCents: 1000 }],
          createdAt: '2026-08-14',
        },
      ],
    }

    saveState(state)
    expect(loadState()).toEqual(state)
  })
})
