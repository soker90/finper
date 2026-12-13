import { and, desc, eq, isNull, notInArray } from 'drizzle-orm'
import { type DB, schema, generateId } from '@soker90/finper-db'

const { investments, investmentTransactions, investmentSettings, categories, transactions, transactionSplits } = schema

export const createInvestmentsRepository = (db: DB) => ({
  list: (user: string) => db.select().from(investments).where(eq(investments.user, user)).all(),
  find: (id: string, user: string) => db.select().from(investments).where(and(eq(investments.id, id), eq(investments.user, user))).get(),
  operations: (investmentId: string, user: string) => db.select().from(investmentTransactions).where(and(eq(investmentTransactions.investmentId, investmentId), eq(investmentTransactions.user, user))).orderBy(desc(investmentTransactions.date)).all(),
  create: (data: { name: string, type: string, startDate: number, notes?: string | null, user: string }) => db.insert(investments).values({ ...data, id: generateId() }).returning().get(),
  updateInvestment: (id: string, user: string, data: Partial<typeof investments.$inferInsert>) => db.update(investments).set(data).where(and(eq(investments.id, id), eq(investments.user, user))).returning().get(),
  deleteInvestment: (id: string, user: string) => db.delete(investments).where(and(eq(investments.id, id), eq(investments.user, user))).run(),
  addOperation: (data: { investmentId: string, type: string, amount: number, date: number, notes?: string | null, transactionId?: string | null, user: string }) => db.insert(investmentTransactions).values({ ...data, id: generateId() }).returning().get(),
  findOperation: (id: string, investmentId: string, user: string) => db.select().from(investmentTransactions).where(and(eq(investmentTransactions.id, id), eq(investmentTransactions.investmentId, investmentId), eq(investmentTransactions.user, user))).get(),
  updateOperation: (id: string, investmentId: string, user: string, data: Partial<typeof investmentTransactions.$inferInsert>) => db.update(investmentTransactions).set(data).where(and(eq(investmentTransactions.id, id), eq(investmentTransactions.investmentId, investmentId), eq(investmentTransactions.user, user))).returning().get(),
  deleteOperation: (id: string, investmentId: string, user: string) => db.delete(investmentTransactions).where(and(eq(investmentTransactions.id, id), eq(investmentTransactions.investmentId, investmentId), eq(investmentTransactions.user, user))).run(),
  getSettings: (user: string) => db.select().from(investmentSettings).where(eq(investmentSettings.user, user)).get(),
  findCategory: (categoryId: string, user: string) => db.select().from(categories).where(and(eq(categories.id, categoryId), eq(categories.user, user))).get(),
  findTransaction: (transactionId: string, user: string) => db.select().from(transactions).where(and(eq(transactions.id, transactionId), eq(transactions.user, user))).get(),
  hasSplits: (transactionId: string, user: string) => Boolean(db.select({ id: transactionSplits.id }).from(transactionSplits).where(and(eq(transactionSplits.transactionId, transactionId), eq(transactionSplits.user, user))).get()),
  operationsByTransaction: (transactionId: string, user: string) => db.select().from(investmentTransactions).where(and(eq(investmentTransactions.transactionId, transactionId), eq(investmentTransactions.user, user))).all(),
  matchingTransactions: (investmentId: string, type: string, user: string) => {
    const settings = db.select().from(investmentSettings).where(eq(investmentSettings.user, user)).get()
    if (type !== 'return_collected' && !settings) return []
    const splitTransactions = db.select({ transactionId: transactionSplits.transactionId }).from(transactionSplits).where(eq(transactionSplits.user, user))
    const candidates = db.select().from(transactions).where(and(
      eq(transactions.user, user),
      type === 'return_collected'
        ? undefined
        : and(eq(transactions.type, 'not_computable'), eq(transactions.categoryId, settings!.categoryId)),
      isNull(transactions.yieldId),
      notInArray(transactions.id, splitTransactions)
    )).orderBy(desc(transactions.date)).all()
    const allocations = db.select().from(investmentTransactions).where(eq(investmentTransactions.user, user)).all()
    const allocationsByTransaction = new Map<string, typeof allocations>()
    for (const operation of allocations) {
      if (!operation.transactionId) continue
      const current = allocationsByTransaction.get(operation.transactionId) ?? []
      current.push(operation)
      allocationsByTransaction.set(operation.transactionId, current)
    }
    return candidates.flatMap((transaction) => {
      if (transaction.amount <= 0) return []
      if (type === 'return_collected' && transaction.type !== 'income' &&
        !(transaction.type === 'not_computable' && settings && transaction.categoryId === settings.categoryId)) return []
      const linked = allocationsByTransaction.get(transaction.id) ?? []
      if (linked.some((operation) => operation.investmentId !== investmentId)) return []
      const allocated = linked.reduce((sum, operation) => sum + Math.round(operation.amount * 100), 0)
      const remaining = Math.round(transaction.amount * 100) - allocated
      return remaining > 0 ? [{ ...transaction, amount: remaining / 100 }] : []
    })
  },
  deleteSettings: (user: string) => db.delete(investmentSettings).where(eq(investmentSettings.user, user)).run(),
  setSettings: (categoryId: string, user: string) => {
    const current = db.select().from(investmentSettings).where(eq(investmentSettings.user, user)).get()
    return current ? db.update(investmentSettings).set({ categoryId }).where(eq(investmentSettings.user, user)).returning().get() : db.insert(investmentSettings).values({ id: generateId(), categoryId, user }).returning().get()
  }
})
