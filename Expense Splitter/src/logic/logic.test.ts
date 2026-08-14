import { describe, expect, it } from 'vitest'
import { largestRemainderRound } from './rounding'
import { splitEqual, splitExact } from './splits'
import { computeBalances } from './balances'
import { settleUp, settleUpExact, settleUpGreedy } from './settleUp'
import type { Expense, Person, Transaction } from '../types'

function applyTransactions(
  balances: Record<string, number>,
  transactions: Transaction[]
): Record<string, number> {
  const result = { ...balances }
  for (const { from, to, amountCents } of transactions) {
    result[from] += amountCents
    result[to] -= amountCents
  }
  return result
}

describe('largestRemainderRound', () => {
  it('splits Rs. 100 three ways, giving the extra cent to the earliest index', () => {
    const rawShare = 100 / 3
    const result = largestRemainderRound(100, [rawShare, rawShare, rawShare])
    expect(result).toEqual([34, 33, 33])
    expect(result.reduce((a, b) => a + b, 0)).toBe(100)
  })

  it('needs no adjustment when shares divide evenly', () => {
    expect(largestRemainderRound(300, [100, 100, 100])).toEqual([100, 100, 100])
  })

  it('distributes leftover cents to the largest remainders first', () => {
    // shares: 10.7, 10.5, 10.2, 10.6 -> total 42, floors sum to 40, leftover 2
    // remainders descending: 10.7(.7), 10.6(.6), 10.5(.5), 10.2(.2)
    const result = largestRemainderRound(42, [10.7, 10.5, 10.2, 10.6])
    expect(result).toEqual([11, 10, 10, 11])
    expect(result.reduce((a, b) => a + b, 0)).toBe(42)
  })

  it('breaks ties by original index order', () => {
    // all four shares have an identical .5 remainder; leftover of 2 cents
    // must go to indices 0 and 1, the earliest in original order
    const result = largestRemainderRound(42, [10.5, 10.5, 10.5, 10.5])
    expect(result).toEqual([11, 11, 10, 10])
  })
})

describe('splitEqual / splitExact', () => {
  it('splits an amount equally using the largest remainder method', () => {
    const splits = splitEqual(100, ['a', 'b', 'c'])
    expect(splits).toEqual([
      { personId: 'a', amountCents: 34 },
      { personId: 'b', amountCents: 33 },
      { personId: 'c', amountCents: 33 },
    ])
  })

  it('passes exact splits through unchanged, even if they do not sum to the total', () => {
    const splits = [
      { personId: 'a', amountCents: 100 },
      { personId: 'b', amountCents: 50 },
    ]
    expect(splitExact(splits)).toBe(splits)
  })
})

describe('computeBalances — PDF scenario (Alice, Bob, Carol, Dave)', () => {
  const people: Person[] = [
    { id: 'alice', name: 'Alice' },
    { id: 'bob', name: 'Bob' },
    { id: 'carol', name: 'Carol' },
    { id: 'dave', name: 'Dave' },
  ]

  const expenses: Expense[] = [
    {
      id: 'e1',
      description: 'Dinner (equal split, all 4)',
      totalAmountCents: 4000,
      paidBy: 'alice',
      splitType: 'equal',
      splits: splitEqual(4000, ['alice', 'bob', 'carol', 'dave']),
      createdAt: '2026-08-01',
    },
    {
      id: 'e2',
      description: 'Movie tickets (exact split)',
      totalAmountCents: 2550,
      paidBy: 'bob',
      splitType: 'exact',
      splits: splitExact([
        { personId: 'alice', amountCents: 1000 },
        { personId: 'bob', amountCents: 550 },
        { personId: 'carol', amountCents: 500 },
        { personId: 'dave', amountCents: 500 },
      ]),
      createdAt: '2026-08-02',
    },
    {
      id: 'e3',
      description: 'Coffee (equal split, partial group: Alice/Carol/Dave only)',
      totalAmountCents: 1000,
      paidBy: 'carol',
      splitType: 'equal',
      splits: splitEqual(1000, ['alice', 'carol', 'dave']),
      createdAt: '2026-08-03',
    },
  ]

  it('computes balances that net to (approximately) zero', () => {
    const balances = computeBalances(people, expenses)
    const total = Object.values(balances).reduce((a, b) => a + b, 0)
    expect(total).toBe(0)
  })

  it('gives each person the expected net balance', () => {
    const balances = computeBalances(people, expenses)
    expect(balances).toEqual({
      alice: 1666,
      bob: 1000,
      carol: -833,
      dave: -1833,
    })
  })

  it('recomputes from scratch, so appending an expense is reflected immediately', () => {
    const balancesBefore = computeBalances(people, expenses)
    const withExtra = [
      ...expenses,
      {
        id: 'e4',
        description: 'Snacks (Dave pays, only Alice owes)',
        totalAmountCents: 200,
        paidBy: 'dave',
        splitType: 'exact' as const,
        splits: [{ personId: 'alice', amountCents: 200 }],
        createdAt: '2026-08-04',
      },
    ]
    const balancesAfter = computeBalances(people, withExtra)
    expect(balancesAfter.dave).toBe(balancesBefore.dave + 200)
  })
})

describe('settleUp — minimizes transaction count', () => {
  it('finds the 2 independent zero-sum pairs instead of naive n-1 transactions', () => {
    const balances = { alice: 1000, bob: -1000, carol: 500, dave: -500 }
    const transactions = settleUpExact(balances)

    expect(transactions).toHaveLength(2)
    expect(applyTransactions(balances, transactions)).toEqual({
      alice: 0,
      bob: 0,
      carol: 0,
      dave: 0,
    })
  })

  it('requires n-1 transactions when no proper subset sums to zero', () => {
    const balances = { alice: 1666, bob: 1000, carol: -833, dave: -1833 }
    const transactions = settleUpExact(balances)

    expect(transactions).toHaveLength(3)
    expect(applyTransactions(balances, transactions)).toEqual({
      alice: 0,
      bob: 0,
      carol: 0,
      dave: 0,
    })
  })

  it('drops zero balances before searching', () => {
    const balances = { alice: 500, bob: -500, carol: 0 }
    const transactions = settleUpExact(balances)
    expect(transactions.some((t) => t.from === 'carol' || t.to === 'carol')).toBe(false)
  })

  it('returns nothing when everyone is already settled', () => {
    expect(settleUpExact({ alice: 0, bob: 0 })).toEqual([])
  })
})

describe('settleUpGreedy', () => {
  it('fully settles every balance, even if not minimal', () => {
    const balances = { alice: 1666, bob: 1000, carol: -833, dave: -1833 }
    const transactions = settleUpGreedy(balances)
    expect(applyTransactions(balances, transactions)).toEqual({
      alice: 0,
      bob: 0,
      carol: 0,
      dave: 0,
    })
  })
})

describe('settleUp dispatcher', () => {
  it('uses the exact algorithm at or below the 20-account threshold', () => {
    const balances = { alice: 1000, bob: -1000, carol: 500, dave: -500 }
    expect(settleUp(balances)).toEqual(settleUpExact(balances))
  })

  it('falls back to greedy above the 20-account threshold, and still fully settles', () => {
    const balances: Record<string, number> = {}
    for (let i = 0; i < 15; i++) balances[`creditor${i}`] = 100
    for (let i = 0; i < 15; i++) balances[`debtor${i}`] = -100

    const transactions = settleUp(balances)
    expect(applyTransactions(balances, transactions)).toEqual(
      Object.fromEntries(Object.keys(balances).map((id) => [id, 0]))
    )
  })
})
