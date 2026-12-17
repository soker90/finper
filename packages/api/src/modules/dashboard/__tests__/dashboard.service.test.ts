import { DashboardService } from '../dashboard.service'
import { createDashboardRepository } from '../dashboard.repository'
import { createInvestmentsRepository } from '../../investments/investments.repository'
import { InvestmentsService } from '../../investments/investments.service'
import { createPensionPlansRepository } from '../../pension-plans/pension-plans.repository'
import { PensionPlansService } from '../../pension-plans/pension-plans.service'
import { generateUsername } from '../../../../test/generate-values'
import { db as sqliteDb } from '../../../db'
import { schema, generateId } from '@soker90/finper-db'
import { eq } from 'drizzle-orm'

const { users, accounts, loans, categories, transactions, creditCards, creditCardMovements, investments, investmentTransactions, pensionPlans, pensions } = schema

describe('Dashboard Service (Part B - getStats)', () => {
  const service = new DashboardService(
    createDashboardRepository(sqliteDb),
    new InvestmentsService(createInvestmentsRepository(sqliteDb)),
    new PensionPlansService(createPensionPlansRepository(sqliteDb))
  )
  const user = generateUsername()
  let accountId: string
  let categoryId: string
  let incomeCategoryId: string
  let creditCardId: string

  beforeAll(() => {
    sqliteDb.insert(users).values({ id: generateId(), username: user, password: 'pwd', createdAt: new Date() }).run()
    accountId = generateId()
    sqliteDb.insert(accounts).values({ id: accountId, name: 'Active', bank: 'B', balance: 500, isActive: true, user }).run()
    categoryId = generateId()
    sqliteDb.insert(categories).values({ id: categoryId, name: 'Comida', type: 'expense', budgetRuleClass: 'none', user }).run()
    incomeCategoryId = generateId()
    sqliteDb.insert(categories).values({ id: incomeCategoryId, name: 'Salario', type: 'income', budgetRuleClass: 'none', user }).run()
    sqliteDb.insert(loans).values({ id: generateId(), name: 'Loan', initialAmount: 8000, pendingAmount: 5000, interestRate: 3, startDate: Date.now(), monthlyPayment: 200, initialEstimatedCost: 9000, accountId, categoryId, user }).run()

    const contributionTransactionId = generateId()
    sqliteDb.insert(transactions).values({ id: contributionTransactionId, date: Date.now(), categoryId, amount: 500, type: 'not_computable', accountId, note: 'Aportación inversión', storeId: null, subscriptionId: null, tags: [], user }).run()

    const investmentId = generateId()
    sqliteDb.insert(investments).values({ id: investmentId, name: 'Depósito', type: 'deposit', startDate: Date.now(), status: 'active', notes: null, user }).run()
    sqliteDb.insert(investmentTransactions).values([
      { id: generateId(), investmentId, transactionId: contributionTransactionId, type: 'contribution', amount: 500, date: Date.now(), notes: null, user },
      { id: generateId(), investmentId, transactionId: null, type: 'capital_recovery', amount: 100, date: Date.now(), notes: null, user },
      { id: generateId(), investmentId, transactionId: null, type: 'return_generated', amount: 50, date: Date.now(), notes: null, user },
      { id: generateId(), investmentId, transactionId: null, type: 'return_collected', amount: 20, date: Date.now(), notes: null, user }
    ]).run()

    const planId = generateId()
    sqliteDb.insert(pensionPlans).values({ id: planId, name: 'Plan', color: '#000000', user }).run()
    sqliteDb.insert(pensions).values({ id: generateId(), planId, date: Date.now(), employeeAmount: 40, employeeUnits: 8, companyAmount: 10, companyUnits: 2, value: 5, user }).run()

    creditCardId = generateId()
    sqliteDb.insert(creditCards).values({ id: creditCardId, name: 'Visa', accountId, user }).run()
    sqliteDb.insert(creditCardMovements).values({ id: generateId(), creditCardId, date: Date.now(), categoryId, amount: 150, type: 'expense', status: 'pending', tags: [], user }).run()
    sqliteDb.insert(creditCardMovements).values({ id: generateId(), creditCardId, date: Date.now(), categoryId, amount: 400, type: 'expense', status: 'paid', tags: [], user }).run()

    const now = Date.now()
    sqliteDb.insert(transactions).values({ id: generateId(), date: now, categoryId: incomeCategoryId, amount: 2000, type: 'income', accountId, note: null, storeId: null, subscriptionId: null, tags: [], user }).run()
    sqliteDb.insert(transactions).values({ id: generateId(), date: now, categoryId, amount: 300, type: 'expense', accountId, note: null, storeId: null, subscriptionId: null, tags: [], user }).run()
  })

  afterAll(() => {
    sqliteDb.delete(investmentTransactions).where(eq(investmentTransactions.user, user)).run()
    sqliteDb.delete(investments).where(eq(investments.user, user)).run()
    sqliteDb.delete(pensions).where(eq(pensions.user, user)).run()
    sqliteDb.delete(pensionPlans).where(eq(pensionPlans.user, user)).run()
    sqliteDb.delete(transactions).where(eq(transactions.user, user)).run()
    sqliteDb.delete(creditCardMovements).where(eq(creditCardMovements.user, user)).run()
    sqliteDb.delete(creditCards).where(eq(creditCards.user, user)).run()
    sqliteDb.delete(loans).where(eq(loans.user, user)).run()
    sqliteDb.delete(categories).where(eq(categories.user, user)).run()
    sqliteDb.delete(accounts).where(eq(accounts.user, user)).run()
    sqliteDb.delete(users).where(eq(users.username, user)).run()
  })

  it('aggregates balances, loans, credit card debt and current-month income/expenses', async () => {
    const result = await service.getStats({ user })
    expect(result.totalBalance).toBe(500)
    expect(result.totalLoansPending).toBe(5000)
    expect(result.totalDebts).toBe(0)
    expect(result.totalCreditCardDebt).toBe(150)
    expect(result.totalLiabilities).toBe(5150)
    expect(result.investmentValue).toBe(430)
    expect(result.investmentCapital).toBe(400)
    expect(result.investmentPendingReturns).toBe(30)
    expect(result.pensionValue).toBe(50)
    expect(result.netWorth).toBe(-4170)
    expect(result.monthlyIncome).toBe(2000)
    expect(result.monthlyExpenses).toBe(300)
  })

  it('returns the full result shape (velocity, health score, insights, rankings)', async () => {
    const result = await service.getStats({ user })
    expect(result).toHaveProperty('expenseVelocity.currentMonth')
    expect(Array.isArray(result.last6Months)).toBe(true)
    expect(result.healthScore).toHaveProperty('total')
    expect(Array.isArray(result.insights)).toBe(true)
    expect(Array.isArray(result.topExpenseCategories)).toBe(true)
    expect(result.pension?.total).toBe(50)
  })
})
