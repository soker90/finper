export type InvestmentOperationType = 'contribution' | 'capital_recovery' | 'return_generated' | 'return_collected'

export type InvestmentOperation = {
  _id: string
  type: InvestmentOperationType
  amount: number
  date: number
  notes: string | null
  transaction: string | null
}

export type Investment = {
  _id: string
  name: string
  type: string
  status: 'active' | 'completed'
  contributed: number
  recovered: number
  outstanding: number
  returnGenerated: number
  returnCollected: number
  operations: InvestmentOperation[]
}

export type InvestmentOperationTarget = {
  investment: Investment
  operation: InvestmentOperation
}

export type MatchingTransaction = {
  _id: string
  date: number
  amount: number
  note: string | null
}
