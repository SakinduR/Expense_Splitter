// Money is stored as integer cents to avoid floating-point rounding errors.
export type Money = number & { readonly __brand: 'Money' }

export function toMoney(cents: number): Money {
  return cents as Money
}

export interface Person {
  id: string
  name: string
}

export type SplitType = 'equal' | 'exact' | 'percentage'

export interface ExpenseShare {
  personId: string
  amount: Money
}

export interface Expense {
  id: string
  description: string
  amount: Money
  paidBy: string
  splitType: SplitType
  shares: ExpenseShare[]
  date: string
}
