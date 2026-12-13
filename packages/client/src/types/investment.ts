export type InvestmentType = 'private_loan' | 'deposit' | 'treasury_bill' | 'fund' | 'other'
export type InvestmentStatus = 'active' | 'completed'
export type InvestmentOperationType = 'contribution' | 'capital_recovery' | 'return_generated' | 'return_collected'

export type InvestmentOperation = {
  _id: string
  investment: string
  transaction: string | null
  type: InvestmentOperationType
  amount: number
  date: number
  notes: string | null
}

export type Investment = {
  _id: string
  name: string
  type: InvestmentType
  startDate: number
  status: InvestmentStatus
  notes: string | null
  contributed: number
  recovered: number
  outstanding: number
  returnGenerated: number
  returnCollected: number
  operations: InvestmentOperation[]
}

export type InvestmentRecord = Pick<Investment, '_id' | 'name' | 'type' | 'startDate' | 'status' | 'notes'>

export type InvestmentOperationTarget = {
  investment: Investment
  operation: InvestmentOperation
}

export type MatchingTransaction = {
  _id: string
  date: number
  amount: number
  type: string
  note: string | null
}

export type InvestmentSettings = { categoryId: string }

export type InvestmentCreateInput = {
  name: string
  type: InvestmentType
  startDate: number
  notes?: string | null
}

export type InvestmentEditInput = Partial<InvestmentCreateInput> & { status?: 'completed' }

export type InvestmentOperationCreateInput = {
  type: InvestmentOperationType
  amount: number
  date: number
  transactionId?: string
  notes?: string | null
}

export type InvestmentOperationEditInput = {
  type?: InvestmentOperationType
  amount?: number
  date?: number
  notes?: string | null
}
