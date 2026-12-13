import { schema } from '@soker90/finper-db'

type InvestmentRow = typeof schema.investments.$inferSelect
type OperationRow = typeof schema.investmentTransactions.$inferSelect
type TransactionRow = typeof schema.transactions.$inferSelect

export const serializeInvestment = (row: InvestmentRow) => ({
  _id: row.id,
  name: row.name,
  type: row.type,
  startDate: row.startDate,
  status: row.status,
  notes: row.notes
})

export const serializeInvestmentOperation = (row: OperationRow) => ({
  _id: row.id,
  investment: row.investmentId,
  transaction: row.transactionId,
  type: row.type,
  amount: row.amount,
  date: row.date,
  notes: row.notes
})

export const serializeMatchingTransaction = (row: TransactionRow) => ({
  _id: row.id,
  date: row.date,
  amount: row.amount,
  type: row.type,
  note: row.note
})
