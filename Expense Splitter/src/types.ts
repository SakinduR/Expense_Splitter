// All money is stored as integer cents. Never use floats for currency.

export interface Person {
  id: string
  name: string
}

export type SplitType = 'equal' | 'exact'

export interface ExpenseSplit {
  personId: string
  amountCents: number
}

export interface Expense {
  id: string
  description: string
  totalAmountCents: number
  paidBy: string
  splitType: SplitType
  splits: ExpenseSplit[]
  createdAt: string
}

export interface Transaction {
  from: string
  to: string
  amountCents: number
}
