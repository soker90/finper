import { db as sqliteDb } from '../../../db'
import { schema, generateId, TRANSACTION } from '@soker90/finper-db'
import { eq } from 'drizzle-orm'
import { createTransactionsRepository } from '../transactions.repository'
import { TransactionsService } from '../transactions.service'
import { createSubscriptionsRepository } from '../../subscriptions/subscriptions.repository'
import { SubscriptionsService } from '../../subscriptions/subscriptions.service'
import { SubscriptionCandidateService } from '../../subscriptions/subscription-candidate.service'
import { generateUsername } from '../../../../test/generate-values'

const { transactions, accounts, categories, stores, users, subscriptionCandidates, subscriptions } = schema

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
    sqliteDb.delete(transactions).where(eq(transactions.user, username)).run()
    sqliteDb.delete(subscriptions).where(eq(subscriptions.user, username)).run()
    sqliteDb.delete(stores).where(eq(stores.user, username)).run()
    sqliteDb.delete(categories).where(eq(categories.user, username)).run()
    sqliteDb.delete(accounts).where(eq(accounts.user, username)).run()
    sqliteDb.delete(users).where(eq(users.username, username)).run()
  })

  afterEach(() => {
    sqliteDb.delete(subscriptionCandidates).where(eq(subscriptionCandidates.user, username)).run()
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

  describe('subscription candidate cleanup', () => {
    it('should delete existing candidates whose transaction no longer exists', () => {
      const candidateId = generateId()
      sqliteDb.insert(subscriptionCandidates).values({
        id: candidateId,
        transactionId: generateId(),
        subscriptionIds: [],
        user: username,
        createdAt: Date.now()
      }).run()

      const service = new SubscriptionCandidateService(subscriptionsRepository, subscriptionsService)

      expect(service.getCandidates(username)).toEqual([])
      expect(sqliteDb.select().from(subscriptionCandidates)
        .where(eq(subscriptionCandidates.id, candidateId)).get()).toBeUndefined()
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
