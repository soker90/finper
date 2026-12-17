import { db as sqliteDb } from '../../../db'
import { schema, generateId, TRANSACTION } from '@soker90/finper-db'
import { eq } from 'drizzle-orm'
import { createTransactionsRepository } from '../transactions.repository'
import { TransactionsService } from '../transactions.service'
import { createInvestmentsRepository } from '../../investments/investments.repository'
import { InvestmentsService } from '../../investments/investments.service'
import { createSubscriptionsRepository } from '../../subscriptions/subscriptions.repository'
import { SubscriptionsService } from '../../subscriptions/subscriptions.service'
import { generateUsername } from '../../../../test/generate-values'

const { transactions, accounts, categories, stores, users, subscriptionCandidates, subscriptions, investments, investmentTransactions, investmentSettings } = schema

describe('Transactions Service', () => {
  const username = generateUsername()
  const repository = createTransactionsRepository(sqliteDb)
  const subscriptionsRepository = createSubscriptionsRepository(sqliteDb)
  const subscriptionsService = new SubscriptionsService(subscriptionsRepository)

  let categoryId: string

  beforeAll(() => {
    sqliteDb.insert(users).values({ id: 'tx-svc-user', username, password: 'pwd', createdAt: new Date() }).run()
    categoryId = generateId()
    sqliteDb.insert(categories).values({ id: categoryId, name: 'Food', type: 'expense', user: username }).run()
  })

  afterAll(() => {
    sqliteDb.delete(investmentTransactions).where(eq(investmentTransactions.user, username)).run()
    sqliteDb.delete(investmentSettings).where(eq(investmentSettings.user, username)).run()
    sqliteDb.delete(investments).where(eq(investments.user, username)).run()
    sqliteDb.delete(transactions).where(eq(transactions.user, username)).run()
    sqliteDb.delete(subscriptions).where(eq(subscriptions.user, username)).run()
    sqliteDb.delete(stores).where(eq(stores.user, username)).run()
    sqliteDb.delete(categories).where(eq(categories.user, username)).run()
    sqliteDb.delete(accounts).where(eq(accounts.user, username)).run()
    sqliteDb.delete(users).where(eq(users.username, username)).run()
  })

  afterEach(() => {
    sqliteDb.delete(subscriptionCandidates).where(eq(subscriptionCandidates.user, username)).run()
    sqliteDb.delete(investmentSettings).where(eq(investmentSettings.user, username)).run()
    sqliteDb.delete(investmentTransactions).where(eq(investmentTransactions.user, username)).run()
    sqliteDb.delete(investments).where(eq(investments.user, username)).run()
    sqliteDb.delete(transactions).where(eq(transactions.user, username)).run()
    sqliteDb.delete(subscriptions).where(eq(subscriptions.user, username)).run()
    sqliteDb.delete(accounts).where(eq(accounts.user, username)).run()
  })

  const insertAccount = (balance: number): string => {
    const id = generateId()
    sqliteDb.insert(accounts).values({ id, name: 'Acc', bank: 'Bank', balance, user: username }).run()
    return id
  }

  const baseParams = (accountId: string, overrides: Record<string, any> = {}) => ({
    date: 1000,
    category: categoryId,
    amount: 10,
    type: TRANSACTION.Expense,
    account: accountId,
    user: username,
    ...overrides
  })

  // Unit: the hook is a wiring contract that cannot be observed from the HTTP client.
  describe('deleteTransaction hook', () => {
    it('should call the onTransactionDeleted hook with the subscriptionId', async () => {
      const accountId = insertAccount(0)
      const onTransactionDeleted = jest.fn()
      const service = new TransactionsService(repository, { onTransactionDeleted })

      const created = await service.addTransaction(baseParams(accountId))
      await service.deleteTransaction(created._id, username)

      expect(onTransactionDeleted).toHaveBeenCalledWith(null)
    })
    it('should delete candidates associated with the transaction', async () => {
      const accountId = insertAccount(0)
      const service = new TransactionsService(repository)
      const created = await service.addTransaction(baseParams(accountId))
      const candidateId = generateId()

      sqliteDb.insert(subscriptionCandidates).values({
        id: candidateId,
        transactionId: created._id,
        subscriptionIds: [],
        user: username,
        createdAt: Date.now()
      }).run()

      await service.deleteTransaction(created._id, username)

      expect(sqliteDb.select().from(subscriptionCandidates)
        .where(eq(subscriptionCandidates.id, candidateId)).get()).toBeUndefined()
    })
  })

  describe('deleteTransaction investment integrity', () => {
    it('prevents deleting a bank movement linked to an investment operation', async () => {
      const accountId = insertAccount(0)
      const service = new TransactionsService(repository)
      const created = await service.addTransaction(baseParams(accountId))
      const investmentId = generateId()
      sqliteDb.insert(investments).values({
        id: investmentId,
        name: 'Depósito',
        type: 'deposit',
        startDate: 1000,
        status: 'active',
        notes: null,
        user: username
      }).run()
      sqliteDb.insert(investmentTransactions).values({
        id: generateId(),
        investmentId,
        transactionId: created._id,
        type: 'contribution',
        amount: 10,
        date: 1000,
        notes: null,
        user: username
      }).run()

      expect(() => service.deleteTransaction(created._id, username)).toThrow(
        expect.objectContaining({ payload: expect.objectContaining({ message: 'No se puede eliminar un movimiento vinculado a una operación de inversión' }) })
      )
      expect(sqliteDb.select().from(transactions).where(eq(transactions.id, created._id)).get()).toBeDefined()
    })
  })

  describe('investment cash flow integration', () => {
    it('reconciles non-computable contributions, recoveries and collected returns without double-counting income', async () => {
      const accountId = insertAccount(1000)
      const investmentCategoryId = generateId()
      const incomeCategoryId = generateId()
      sqliteDb.insert(categories).values([
        { id: investmentCategoryId, name: 'Inversiones', type: 'not_computable', user: username },
        { id: incomeCategoryId, name: 'Intereses', type: 'income', user: username }
      ]).run()

      const investmentId = generateId()
      sqliteDb.insert(investments).values({
        id: investmentId,
        name: 'Depósito',
        type: 'deposit',
        startDate: 1000,
        status: 'active',
        notes: null,
        user: username
      }).run()

      const transactionsService = new TransactionsService(repository)
      const investmentsService = new InvestmentsService(createInvestmentsRepository(sqliteDb))
      investmentsService.setSettings(investmentCategoryId, username)

      const contribution = await transactionsService.addTransaction(baseParams(accountId, {
        type: TRANSACTION.NotComputable,
        category: investmentCategoryId,
        amount: 500
      }))
      expect(sqliteDb.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(1000)
      investmentsService.addOperation({
        investmentId,
        type: 'contribution',
        amount: 500,
        date: 1000,
        transactionId: contribution._id,
        user: username
      
      })
      expect(sqliteDb.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(500)

      const recovery = await transactionsService.addTransaction(baseParams(accountId, {
        type: TRANSACTION.NotComputable,
        category: investmentCategoryId,
        amount: 100
      }))
      investmentsService.addOperation({
        investmentId,
        type: 'capital_recovery',
        amount: 100,
        date: 1000,
        transactionId: recovery._id,
        user: username
      
      })
      expect(sqliteDb.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(600)

      const collectedReturn = await transactionsService.addTransaction(baseParams(accountId, {
        type: TRANSACTION.NotComputable,
        category: investmentCategoryId,
        amount: 50
      }))
      investmentsService.addOperation({
        investmentId,
        type: 'return_collected',
        amount: 50,
        date: 1000,
        transactionId: collectedReturn._id,
        user: username
      
      })
      expect(sqliteDb.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(650)

      const income = await transactionsService.addTransaction(baseParams(accountId, {
        type: TRANSACTION.Income,
        category: incomeCategoryId,
        amount: 25
      }))
      expect(sqliteDb.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(675)
      investmentsService.addOperation({
        investmentId,
        type: 'return_collected',
        amount: 25,
        date: 1000,
        transactionId: income._id,
        user: username
      
      })
      expect(sqliteDb.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(675)
    })
  })

  describe('investment-linked movement integrity', () => {
    it('prevents changing the account of a linked movement', async () => {
      const sourceAccountId = insertAccount(100)
      const destinationAccountId = insertAccount(0)
      const service = new TransactionsService(repository)
      const created = await service.addTransaction(baseParams(sourceAccountId, {
        type: TRANSACTION.NotComputable,
        amount: 25
      }))
      const investmentId = generateId()
      sqliteDb.insert(investments).values({
        id: investmentId,
        name: 'Depósito',
        type: 'deposit',
        startDate: 1000,
        status: 'active',
        notes: null,
        user: username
      }).run()
      sqliteDb.insert(investmentTransactions).values({
        id: generateId(),
        investmentId,
        transactionId: created._id,
        type: 'contribution',
        amount: 25,
        date: 1000,
        notes: null,
        user: username
      }).run()

      expect(() => service.editTransaction({
        id: created._id,
        value: { user: username, account: destinationAccountId }
      })).toThrow(expect.objectContaining({
        payload: expect.objectContaining({
          message: 'Desvincula el movimiento de la inversión antes de modificar su cuenta, importe, categoría, fecha o tipo'
        })
      }))
      expect(sqliteDb.select().from(accounts).where(eq(accounts.id, sourceAccountId)).get()?.balance).toBe(100)
      expect(sqliteDb.select().from(accounts).where(eq(accounts.id, destinationAccountId)).get()?.balance).toBe(0)
    })
  })

  describe('deleteTransaction subscription recalculation', () => {
    const createSubscription = (accountId: string): string => {
      return subscriptionsRepository.create({
        name: 'Monthly subscription',
        amount: 10,
        cycle: 1,
        categoryId,
        accountId,
        user: username
      }).id
    }

    const createService = () => new TransactionsService(repository, {
      onTransactionDeleted: subscriptionId => {
        if (subscriptionId) subscriptionsService.recalculateNextPaymentDate(subscriptionId)
      }
    })

    it('should clear the next payment date when deleting the last linked transaction', async () => {
      const accountId = insertAccount(0)
      const subscriptionId = createSubscription(accountId)
      const transactionDate = new Date(2025, 0, 15).getTime()
      const created = await createService().addTransaction(baseParams(accountId, {
        date: transactionDate,
        subscriptionId
      }))

      subscriptionsService.recalculateNextPaymentDate(subscriptionId)
      expect(subscriptionsRepository.findByIdAny(subscriptionId)?.nextPaymentDate)
        .toBe(new Date(2025, 1, 15).getTime())

      await createService().deleteTransaction(created._id, username)

      expect(subscriptionsRepository.findByIdAny(subscriptionId)?.nextPaymentDate).toBeNull()
    })

    it('should recalculate from the latest remaining linked transaction', async () => {
      const accountId = insertAccount(0)
      const subscriptionId = createSubscription(accountId)
      const earlierDate = new Date(2025, 0, 15).getTime()
      const laterDate = new Date(2025, 0, 20).getTime()
      const service = createService()
      const remaining = await service.addTransaction(baseParams(accountId, {
        date: earlierDate,
        subscriptionId
      }))
      const deleted = await service.addTransaction(baseParams(accountId, {
        date: laterDate,
        subscriptionId
      }))

      await service.deleteTransaction(deleted._id, username)

      expect(subscriptionsRepository.findByIdAny(subscriptionId)?.nextPaymentDate)
        .toBe(new Date(2025, 1, 15).getTime())
      expect(subscriptionsRepository.findTransactionsBySubscription(subscriptionId, username).map(transaction => transaction.id))
        .toEqual([remaining._id])
    })
  })
})
