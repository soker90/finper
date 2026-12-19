import { and, desc, eq, gt, inArray, isNull, notInArray, or, sql } from 'drizzle-orm'
import { type DB, schema, generateId } from '@soker90/finper-db'

const { investments, investmentTransactions, investmentSettings, categories, transactions, transactionSplits, subscriptionCandidates, creditCardMovements } = schema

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

const getAccountBalanceImpact = (
  operation: Pick<InvestmentOperation, 'type' | 'amount'>,
  transaction?: Pick<Transaction, 'type' | 'accountId'>
): number => {
  if (transaction?.type !== 'not_computable') return 0

  switch (operation.type) {
    case 'contribution':
      return -operation.amount
    case 'capital_recovery':
    case 'return_collected':
      return operation.amount
    default:
      return 0
  }
}

type DBTransaction = Parameters<Parameters<DB['transaction']>[0]>[0]

const adjustAccountBalance = (tx: DBTransaction, transaction: Transaction | undefined, amount: number, user: string) => {
  if (!transaction || amount === 0) return

  tx.update(schema.accounts)
    .set({ balance: sql`ROUND(${schema.accounts.balance} + ${amount}, 2)` })
    .where(and(eq(schema.accounts.id, transaction.accountId), eq(schema.accounts.user, user)))
    .run()
}

const getDeleteBalanceImpact = (
  operation: Pick<InvestmentOperation, 'type' | 'amount'>,
  transaction?: Pick<Transaction, 'type' | 'accountId' | 'amount'>
): number => {
  if (transaction?.type === 'income') return -transaction.amount
  return -getAccountBalanceImpact(operation, transaction)
}

const isCreditCardSettlement = (tx: DBTransaction, transactionId: string, user: string): boolean =>
  Boolean(tx.select({ id: creditCardMovements.id })
    .from(creditCardMovements)
    .where(and(
      eq(creditCardMovements.transactionId, transactionId),
      eq(creditCardMovements.user, user)
    ))
    .get())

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

    return linkedOperations.length === 0 ? [transaction] : []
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

  deleteInvestment: (id: string, user: string): string[] => {
    return db.transaction((tx) => {
      const operations = tx.select().from(investmentTransactions)
        .where(and(
          eq(investmentTransactions.investmentId, id),
          eq(investmentTransactions.user, user)
        ))
        .all()
      const linkedTransactions = new Map<string, Transaction>()
      const adjustedIncomeTransactions = new Set<string>()
      const affectedSubscriptions = new Set<string>()

      for (const operation of operations) {
        if (!operation.transactionId) continue
        const transaction = tx.select().from(transactions)
          .where(and(eq(transactions.id, operation.transactionId), eq(transactions.user, user)))
          .get()
        if (!transaction) continue
        const isCardSettlement = isCreditCardSettlement(tx, transaction.id, user)
        if (transaction.type === 'income') {
          if (!isCardSettlement && !adjustedIncomeTransactions.has(transaction.id)) {
            adjustAccountBalance(tx, transaction, -transaction.amount, user)
            adjustedIncomeTransactions.add(transaction.id)
          }
        } else {
          adjustAccountBalance(tx, transaction, getDeleteBalanceImpact(operation, transaction), user)
        }
        linkedTransactions.set(transaction.id, transaction)
      }

      tx.delete(investmentTransactions)
        .where(and(
          eq(investmentTransactions.investmentId, id),
          eq(investmentTransactions.user, user)
        ))
        .run()

      for (const transaction of linkedTransactions.values()) {
        if (isCreditCardSettlement(tx, transaction.id, user)) continue
        if (transaction.subscriptionId) affectedSubscriptions.add(transaction.subscriptionId)
        tx.delete(subscriptionCandidates)
          .where(and(eq(subscriptionCandidates.transactionId, transaction.id), eq(subscriptionCandidates.user, user)))
          .run()
        tx.delete(transactions)
          .where(and(eq(transactions.id, transaction.id), eq(transactions.user, user)))
          .run()
      }

      tx.delete(investments)
        .where(and(eq(investments.id, id), eq(investments.user, user)))
        .run()
      return [...affectedSubscriptions]
    })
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
    db.transaction((tx) => {
      const transaction = data.transactionId
        ? tx.select().from(transactions)
          .where(and(eq(transactions.id, data.transactionId), eq(transactions.user, data.user)))
          .get()
        : undefined
      const operation = tx.insert(investmentTransactions)
        .values({ ...data, id: generateId() })
        .returning()
        .get()

      adjustAccountBalance(tx, transaction, getAccountBalanceImpact(operation, transaction), data.user)
      return operation
    }),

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
    db.transaction((tx) => {
      const current = tx.select().from(investmentTransactions)
        .where(and(
          eq(investmentTransactions.id, id),
          eq(investmentTransactions.investmentId, investmentId),
          eq(investmentTransactions.user, user)
        ))
        .get()
      if (!current) return undefined

      const currentTransaction = current.transactionId
        ? tx.select().from(transactions)
          .where(and(eq(transactions.id, current.transactionId), eq(transactions.user, user)))
          .get()
        : undefined
      const updated = tx.update(investmentTransactions).set(data)
        .where(and(
          eq(investmentTransactions.id, id),
          eq(investmentTransactions.investmentId, investmentId),
          eq(investmentTransactions.user, user)
        ))
        .returning()
        .get()
      const updatedTransaction = updated.transactionId
        ? tx.select().from(transactions)
          .where(and(eq(transactions.id, updated.transactionId), eq(transactions.user, user)))
          .get()
        : undefined

      adjustAccountBalance(tx, currentTransaction, -getAccountBalanceImpact(current, currentTransaction), user)
      adjustAccountBalance(tx, updatedTransaction, getAccountBalanceImpact(updated, updatedTransaction), user)
      return updated
    }),

  deleteOperation: (id: string, investmentId: string, user: string): string | null => {
    return db.transaction((tx) => {
      const operation = tx.select().from(investmentTransactions)
        .where(and(
          eq(investmentTransactions.id, id),
          eq(investmentTransactions.investmentId, investmentId),
          eq(investmentTransactions.user, user)
        ))
        .get()
      if (!operation) return null

      const transaction = operation.transactionId
        ? tx.select().from(transactions)
          .where(and(eq(transactions.id, operation.transactionId), eq(transactions.user, user)))
          .get()
        : undefined
      const isCardSettlement = transaction ? isCreditCardSettlement(tx, transaction.id, user) : false
      const otherOperations = transaction
        ? tx.select().from(investmentTransactions)
          .where(and(
            eq(investmentTransactions.transactionId, transaction.id),
            eq(investmentTransactions.user, user)
          ))
          .all()
          .filter(({ id: linkedOperationId }) => linkedOperationId !== id)
        : []

      if (transaction && (transaction.type !== 'income' || (otherOperations.length === 0 && !isCardSettlement))) {
        adjustAccountBalance(tx, transaction, getDeleteBalanceImpact(operation, transaction), user)
      }

      tx.delete(investmentTransactions)
        .where(and(
          eq(investmentTransactions.id, id),
          eq(investmentTransactions.investmentId, investmentId),
          eq(investmentTransactions.user, user)
        ))
        .run()

      if (transaction && otherOperations.length === 0 && !isCardSettlement) {
        tx.delete(subscriptionCandidates)
          .where(and(eq(subscriptionCandidates.transactionId, transaction.id), eq(subscriptionCandidates.user, user)))
          .run()
        tx.delete(transactions)
          .where(and(eq(transactions.id, transaction.id), eq(transactions.user, user)))
          .run()
        return transaction.subscriptionId
      }
      return null
    })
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
