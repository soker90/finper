import { and, desc, eq, gt, inArray, isNull, notInArray, or } from 'drizzle-orm'
import { type DB, schema, generateId } from '@soker90/finper-db'

const { investments, investmentTransactions, investmentSettings, categories, transactions, transactionSplits } = schema

type Investment = typeof investments.$inferSelect
type NewInvestment = typeof investments.$inferInsert
type InvestmentOperation = typeof investmentTransactions.$inferSelect
type NewInvestmentOperation = typeof investmentTransactions.$inferInsert
type InvestmentSettings = typeof investmentSettings.$inferSelect
type Transaction = typeof transactions.$inferSelect

const groupOperationsByTransaction = (operations: InvestmentOperation[]) => {
  const grouped = new Map<string, InvestmentOperation[]>()

  for (const operation of operations) {
    if (!operation.transactionId) continue

    const linkedOperations = grouped.get(operation.transactionId) ?? []
    linkedOperations.push(operation)
    grouped.set(operation.transactionId, linkedOperations)
  }

  return grouped
}

const getRemainingAmount = (transaction: Transaction, operations: InvestmentOperation[]) => {
  const allocatedCents = operations.reduce(
    (total, operation) => total + Math.round(operation.amount * 100),
    0
  )

  return Math.round(transaction.amount * 100) - allocatedCents
}

const getMatchingTransactions = (db: DB, investmentId: string, type: string, user: string) => {
  const settings = db.select()
    .from(investmentSettings)
    .where(eq(investmentSettings.user, user))
    .get()

  if (type !== 'return_collected' && !settings) return []

  const splitTransactions = db.select({ transactionId: transactionSplits.transactionId })
    .from(transactionSplits)
    .where(eq(transactionSplits.user, user))

  const candidates = db.select()
    .from(transactions)
    .where(and(
      eq(transactions.user, user),
      type === 'return_collected'
        ? settings
          ? or(
            eq(transactions.type, 'income'),
            and(eq(transactions.type, 'not_computable'), eq(transactions.categoryId, settings.categoryId))
          )
          : eq(transactions.type, 'income')
        : settings && eq(transactions.categoryId, settings.categoryId),
      type === 'return_collected' || !settings
        ? undefined
        : eq(transactions.type, 'not_computable'),
      gt(transactions.amount, 0),
      isNull(transactions.yieldId),
      notInArray(transactions.id, splitTransactions)
    ))
    .orderBy(desc(transactions.date))
    .all()

  if (candidates.length === 0) return []

  const operations = db.select()
    .from(investmentTransactions)
    .where(and(
      eq(investmentTransactions.user, user),
      inArray(investmentTransactions.transactionId, candidates.map(({ id }) => id))
    ))
    .all()
  const operationsByTransaction = groupOperationsByTransaction(operations)

  return candidates.flatMap((transaction) => {
    const linkedOperations = operationsByTransaction.get(transaction.id) ?? []
    if (linkedOperations.some((operation) => operation.investmentId !== investmentId)) return []

    const remainingCents = getRemainingAmount(transaction, linkedOperations)
    return remainingCents > 0
      ? [{ ...transaction, amount: remainingCents / 100 }]
      : []
  })
}

export const createInvestmentsRepository = (db: DB) => ({
  list: (user: string): Investment[] =>
    db.select().from(investments).where(eq(investments.user, user)).all(),

  find: (id: string, user: string): Investment | undefined =>
    db.select().from(investments)
      .where(and(eq(investments.id, id), eq(investments.user, user)))
      .get(),

  operations: (investmentId: string, user: string): InvestmentOperation[] =>
    db.select().from(investmentTransactions)
      .where(and(
        eq(investmentTransactions.investmentId, investmentId),
        eq(investmentTransactions.user, user)
      ))
      .orderBy(desc(investmentTransactions.date))
      .all(),

  operationsForUser: (user: string): InvestmentOperation[] =>
    db.select().from(investmentTransactions)
      .where(eq(investmentTransactions.user, user))
      .orderBy(desc(investmentTransactions.date))
      .all(),

  create: (data: {
    name: string
    type: string
    startDate: number
    notes?: string | null
    user: string
  }): Investment =>
    db.insert(investments).values({ ...data, id: generateId() }).returning().get(),

  updateInvestment: (id: string, user: string, data: Partial<NewInvestment>): Investment | undefined =>
    db.update(investments).set(data)
      .where(and(eq(investments.id, id), eq(investments.user, user)))
      .returning()
      .get(),

  deleteInvestment: (id: string, user: string): void => {
    db.delete(investments)
      .where(and(eq(investments.id, id), eq(investments.user, user)))
      .run()
  },

  addOperation: (data: {
    investmentId: string
    type: string
    amount: number
    date: number
    notes?: string | null
    transactionId?: string | null
    user: string
  }): InvestmentOperation =>
    db.insert(investmentTransactions).values({ ...data, id: generateId() }).returning().get(),

  findOperation: (id: string, investmentId: string, user: string): InvestmentOperation | undefined =>
    db.select().from(investmentTransactions)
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
    data: Partial<NewInvestmentOperation>
  ): InvestmentOperation | undefined =>
    db.update(investmentTransactions).set(data)
      .where(and(
        eq(investmentTransactions.id, id),
        eq(investmentTransactions.investmentId, investmentId),
        eq(investmentTransactions.user, user)
      ))
      .returning()
      .get(),

  deleteOperation: (id: string, investmentId: string, user: string): void => {
    db.delete(investmentTransactions)
      .where(and(
        eq(investmentTransactions.id, id),
        eq(investmentTransactions.investmentId, investmentId),
        eq(investmentTransactions.user, user)
      ))
      .run()
  },

  getSettings: (user: string): InvestmentSettings | undefined =>
    db.select().from(investmentSettings)
      .where(eq(investmentSettings.user, user))
      .get(),

  findCategory: (categoryId: string, user: string) =>
    db.select().from(categories)
      .where(and(eq(categories.id, categoryId), eq(categories.user, user)))
      .get(),

  findTransaction: (transactionId: string, user: string): Transaction | undefined =>
    db.select().from(transactions)
      .where(and(eq(transactions.id, transactionId), eq(transactions.user, user)))
      .get(),

  hasSplits: (transactionId: string, user: string): boolean =>
    Boolean(
      db.select({ id: transactionSplits.id }).from(transactionSplits)
        .where(and(
          eq(transactionSplits.transactionId, transactionId),
          eq(transactionSplits.user, user)
        ))
        .get()
    ),

  operationsByTransaction: (transactionId: string, user: string): InvestmentOperation[] =>
    db.select().from(investmentTransactions)
      .where(and(
        eq(investmentTransactions.transactionId, transactionId),
        eq(investmentTransactions.user, user)
      ))
      .all(),

  matchingTransactions: (investmentId: string, type: string, user: string) =>
    getMatchingTransactions(db, investmentId, type, user),

  deleteSettings: (user: string): void => {
    db.delete(investmentSettings).where(eq(investmentSettings.user, user)).run()
  },

  setSettings: (categoryId: string, user: string): InvestmentSettings => {
    const currentSettings = db.select().from(investmentSettings)
      .where(eq(investmentSettings.user, user))
      .get()

    if (currentSettings) {
      return db.update(investmentSettings).set({ categoryId })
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
