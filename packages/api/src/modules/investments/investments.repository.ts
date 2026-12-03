import { and, desc, eq, isNull, isNotNull, notInArray, or } from 'drizzle-orm'
import { type DB, schema, generateId } from '@soker90/finper-db'

const { investments, investmentTransactions, investmentSettings, categories, transactions, transactionSplits } = schema

export const createInvestmentsRepository = (db: DB) => ({
  list: (user: string) => db.select().from(investments).where(eq(investments.user, user)).all(),
  find: (id: string, user: string) => db.select().from(investments).where(and(eq(investments.id, id), eq(investments.user, user))).get(),
  operations: (investmentId: string, user: string) => db.select().from(investmentTransactions).where(and(eq(investmentTransactions.investmentId, investmentId), eq(investmentTransactions.user, user))).orderBy(desc(investmentTransactions.date)).all(),
  create: (data: { name: string, type: string, startDate: number, notes?: string | null, user: string }) => db.insert(investments).values({ ...data, id: generateId() }).returning().get(),
  addOperation: (data: { investmentId: string, type: string, amount: number, date: number, notes?: string | null, transactionId?: string | null, user: string }) => db.insert(investmentTransactions).values({ ...data, id: generateId() }).returning().get(),
  getSettings: (user: string) => db.select().from(investmentSettings).where(eq(investmentSettings.user, user)).get(),
  findCategory: (categoryId: string, user: string) => db.select().from(categories).where(and(eq(categories.id, categoryId), eq(categories.user, user))).get(),
  findTransaction: (transactionId: string, user: string) => db.select().from(transactions).where(and(eq(transactions.id, transactionId), eq(transactions.user, user))).get(),
  hasSplits: (transactionId: string, user: string) => Boolean(db.select({ id: transactionSplits.id }).from(transactionSplits).where(and(eq(transactionSplits.transactionId, transactionId), eq(transactionSplits.user, user))).get()),
  operationsByTransaction: (transactionId: string, user: string) => db.select().from(investmentTransactions).where(and(eq(investmentTransactions.transactionId, transactionId), eq(investmentTransactions.user, user))).all(),
  matchingTransactions: (investmentId: string, type: string, user: string) => {
    const settings = db.select().from(investmentSettings).where(eq(investmentSettings.user, user)).get()
    if (type !== 'return_collected' && !settings) return []
    const splitTransactions = db.select({ transactionId: transactionSplits.transactionId }).from(transactionSplits).where(eq(transactionSplits.user, user))
    const linkedToOtherInvestment = db.select({ transactionId: investmentTransactions.transactionId }).from(investmentTransactions).where(and(eq(investmentTransactions.user, user), isNotNull(investmentTransactions.transactionId), notInArray(investmentTransactions.investmentId, [investmentId])))
    return db.select().from(transactions).where(and(
      eq(transactions.user, user),
      type === 'return_collected' ? or(eq(transactions.type, 'income'), settings ? and(eq(transactions.type, 'not_computable'), eq(transactions.categoryId, settings.categoryId)) : undefined) : and(eq(transactions.type, 'not_computable'), eq(transactions.categoryId, settings!.categoryId)),
      isNull(transactions.yieldId),
      notInArray(transactions.id, splitTransactions),
      notInArray(transactions.id, linkedToOtherInvestment)
    )).all()
  },
  setSettings: (categoryId: string, user: string) => {
    const current = db.select().from(investmentSettings).where(eq(investmentSettings.user, user)).get()
    return current ? db.update(investmentSettings).set({ categoryId }).where(eq(investmentSettings.user, user)).returning().get() : db.insert(investmentSettings).values({ id: generateId(), categoryId, user }).returning().get()
  }
})
