import { and, desc, eq, isNull, notInArray } from 'drizzle-orm'
import { type DB, schema, generateId } from '@soker90/finper-db'

const {
  investments,
  investmentTransactions,
  investmentSettings,
  categories,
  transactions,
  transactionSplits
} = schema

type InvestmentOperation = typeof investmentTransactions.$inferSelect

const groupOperationsByTransaction = (operations: InvestmentOperation[]) => {
  const operationsByTransaction = new Map<string, InvestmentOperation[]>()

  for (const operation of operations) {
    if (!operation.transactionId) continue

    const linkedOperations = operationsByTransaction.get(operation.transactionId) ?? []
    linkedOperations.push(operation)
    operationsByTransaction.set(operation.transactionId, linkedOperations)
  }

  return operationsByTransaction
}

const isEligibleReturnTransaction = (
  transaction: typeof transactions.$inferSelect,
  settings: typeof investmentSettings.$inferSelect | undefined
) => transaction.type === 'income' || (
  transaction.type === 'not_computable' &&
  Boolean(settings) &&
  transaction.categoryId === settings?.categoryId
)

const getRemainingTransactionAmount = (
  transactionAmount: number,
  linkedOperations: InvestmentOperation[]
) => {
  const allocatedAmount = linkedOperations.reduce(
    (total, operation) => total + Math.round(operation.amount * 100),
    0
  )

  return Math.round(transactionAmount * 100) - allocatedAmount
}

export const createInvestmentsRepository = (db: DB) => ({
  list: (user: string) =>
    db.select()
      .from(investments)
      .where(eq(investments.user, user))
      .all(),

  find: (id: string, user: string) =>
    db.select()
      .from(investments)
      .where(and(eq(investments.id, id), eq(investments.user, user)))
      .get(),

  operations: (investmentId: string, user: string) =>
    db.select()
      .from(investmentTransactions)
      .where(and(
        eq(investmentTransactions.investmentId, investmentId),
        eq(investmentTransactions.user, user)
      ))
      .orderBy(desc(investmentTransactions.date))
      .all(),

  create: (data: {
    name: string
    type: string
    startDate: number
    notes?: string | null
    user: string
  }) =>
    db.insert(investments)
      .values({ ...data, id: generateId() })
      .returning()
      .get(),

  updateInvestment: (
    id: string,
    user: string,
    data: Partial<typeof investments.$inferInsert>
  ) =>
    db.update(investments)
      .set(data)
      .where(and(eq(investments.id, id), eq(investments.user, user)))
      .returning()
      .get(),

  deleteInvestment: (id: string, user: string) =>
    db.delete(investments)
      .where(and(eq(investments.id, id), eq(investments.user, user)))
      .run(),

  addOperation: (data: {
    investmentId: string
    type: string
    amount: number
    date: number
    notes?: string | null
    transactionId?: string | null
    user: string
  }) =>
    db.insert(investmentTransactions)
      .values({ ...data, id: generateId() })
      .returning()
      .get(),

  findOperation: (id: string, investmentId: string, user: string) =>
    db.select()
      .from(investmentTransactions)
      .where(and(
        eq(investmentTransactions.id, id),
        eq(investmentTransactions.investmentId, investmentId),
        eq(investmentTransactions.user, user)
      ))
      .get(),

  updateOperation: (
    id: string,
    investmentId: string,
    user: string,
    data: Partial<typeof investmentTransactions.$inferInsert>
  ) =>
    db.update(investmentTransactions)
      .set(data)
      .where(and(
        eq(investmentTransactions.id, id),
        eq(investmentTransactions.investmentId, investmentId),
        eq(investmentTransactions.user, user)
      ))
      .returning()
      .get(),

  deleteOperation: (id: string, investmentId: string, user: string) =>
    db.delete(investmentTransactions)
      .where(and(
        eq(investmentTransactions.id, id),
        eq(investmentTransactions.investmentId, investmentId),
        eq(investmentTransactions.user, user)
      ))
      .run(),

  getSettings: (user: string) =>
    db.select()
      .from(investmentSettings)
      .where(eq(investmentSettings.user, user))
      .get(),

  findCategory: (categoryId: string, user: string) =>
    db.select()
      .from(categories)
      .where(and(eq(categories.id, categoryId), eq(categories.user, user)))
      .get(),

  findTransaction: (transactionId: string, user: string) =>
    db.select()
      .from(transactions)
      .where(and(eq(transactions.id, transactionId), eq(transactions.user, user)))
      .get(),

  hasSplits: (transactionId: string, user: string) =>
    Boolean(
      db.select({ id: transactionSplits.id })
        .from(transactionSplits)
        .where(and(
          eq(transactionSplits.transactionId, transactionId),
          eq(transactionSplits.user, user)
        ))
        .get()
    ),

  operationsByTransaction: (transactionId: string, user: string) =>
    db.select()
      .from(investmentTransactions)
      .where(and(
        eq(investmentTransactions.transactionId, transactionId),
        eq(investmentTransactions.user, user)
      ))
      .all(),

  matchingTransactions: (investmentId: string, type: string, user: string) => {
    const settings = db.select()
      .from(investmentSettings)
      .where(eq(investmentSettings.user, user))
      .get()

    if (type !== 'return_collected' && !settings) return []

    const splitTransactions = db.select({
      transactionId: transactionSplits.transactionId
    })
      .from(transactionSplits)
      .where(eq(transactionSplits.user, user))

    const candidates = db.select()
      .from(transactions)
      .where(and(
        eq(transactions.user, user),
        type === 'return_collected'
          ? undefined
          : and(
            eq(transactions.type, 'not_computable'),
            eq(transactions.categoryId, settings!.categoryId)
          ),
        isNull(transactions.yieldId),
        notInArray(transactions.id, splitTransactions)
      ))
      .orderBy(desc(transactions.date))
      .all()

    const operations = db.select()
      .from(investmentTransactions)
      .where(eq(investmentTransactions.user, user))
      .all()

    const operationsByTransaction = groupOperationsByTransaction(operations)

    return candidates.flatMap((transaction) => {
      if (transaction.amount <= 0) return []

      if (
        type === 'return_collected' &&
        !isEligibleReturnTransaction(transaction, settings)
      ) {
        return []
      }

      const linkedOperations = operationsByTransaction.get(transaction.id) ?? []
      const belongsToAnotherInvestment = linkedOperations.some(
        (operation) => operation.investmentId !== investmentId
      )

      if (belongsToAnotherInvestment) return []

      const remainingAmount = getRemainingTransactionAmount(
        transaction.amount,
        linkedOperations
      )

      return remainingAmount > 0
        ? [{ ...transaction, amount: remainingAmount / 100 }]
        : []
    })
  },

  deleteSettings: (user: string) =>
    db.delete(investmentSettings)
      .where(eq(investmentSettings.user, user))
      .run(),

  setSettings: (categoryId: string, user: string) => {
    const currentSettings = db.select()
      .from(investmentSettings)
      .where(eq(investmentSettings.user, user))
      .get()

    if (currentSettings) {
      return db.update(investmentSettings)
        .set({ categoryId })
        .where(eq(investmentSettings.user, user))
        .returning()
        .get()
    }

    return db.insert(investmentSettings)
      .values({ id: generateId(), categoryId, user })
      .returning()
      .get()
  }
})
