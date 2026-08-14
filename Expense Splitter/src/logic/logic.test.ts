import { describe, expect, it } from 'vitest'
import { splitByLargestRemainder } from './rounding'
import { computeBalances } from './balances'
import { settleUp } from './settleUp'
import { toMoney, type Expense } from '../types'

describe('splitByLargestRemainder', () => {
  it('splits evenly when divisible', () => {
    expect(splitByLargestRemainder(toMoney(300), [1, 1, 1])).toEqual([100, 100, 100])
  })

  it('distributes the remainder without losing cents', () => {
    const result = splitByLargestRemainder(toMoney(100), [1, 1, 1])
    expect(result.reduce((a, b) => a + b, 0)).toBe(100)
  })
})

describe('computeBalances', () => {
  it('nets a single expense between payer and sharer', () => {
    const expenses: Expense[] = [
      {
        id: '1',
        description: 'Dinner',
        amount: toMoney(1000),
        paidBy: 'alice',
        splitType: 'equal',
        shares: [
          { personId: 'alice', amount: toMoney(500) },
          { personId: 'bob', amount: toMoney(500) },
        ],
        date: '2026-08-14',
      },
    ]

    const balances = computeBalances(expenses)
    expect(balances.alice).toBe(500)
    expect(balances.bob).toBe(-500)
  })
})

describe('settleUp', () => {
  it('settles a two-person balance in one transaction', () => {
    const transactions = settleUp({ alice: toMoney(500), bob: toMoney(-500) })
    expect(transactions).toEqual([{ from: 'bob', to: 'alice', amount: 500 }])
  })

  it('leaves nothing to settle when balances are all zero', () => {
    expect(settleUp({ alice: toMoney(0), bob: toMoney(0) })).toEqual([])
  })
})
