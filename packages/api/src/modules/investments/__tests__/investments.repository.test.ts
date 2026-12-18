import { eq } from 'drizzle-orm'
import { schema, generateId, type DB } from '@soker90/finper-db'
import { createTestDb, closeTestDb } from '../../../../test/helpers/db'
import { generateUsername } from '../../../../test/generate-values'
import { createInvestmentsRepository } from '../investments.repository'

const { users, accounts, categories, transactions, transactionSplits, investments, investmentTransactions, investmentSettings, creditCards, creditCardMovements } = schema

describe('InvestmentsRepository', () => {
  let db: DB
  let repository: ReturnType<typeof createInvestmentsRepository>
  let user: string
  let accountId: string
  let investmentId: string
  let categoryId: string
  let incomeCategoryId: string

  const addTransaction = (type: string, categoryIdValue: string, amount = 100, date = 1000) => {
    const id = generateId()
    db.insert(transactions).values({ id, date, categoryId: categoryIdValue, amount, type, accountId, note: null, storeId: null, subscriptionId: null, tags: [], user }).run()
    return id
  }

  beforeEach(() => {
    db = createTestDb()
    repository = createInvestmentsRepository(db)
    user = generateUsername()
    db.insert(users).values({ id: generateId(), username: user, password: 'pwd', createdAt: new Date() }).run()
    accountId = generateId()
    db.insert(accounts).values({ id: accountId, name: 'Cuenta', bank: 'Banco', balance: 0, user }).run()
    categoryId = generateId()
    incomeCategoryId = generateId()
    db.insert(categories).values([
      { id: categoryId, name: 'Inversiones', type: 'not_computable', budgetRuleClass: 'none', user },
      { id: incomeCategoryId, name: 'Intereses', type: 'income', budgetRuleClass: 'none', user }
    ]).run()
    const investment = repository.create({ name: 'Depósito', type: 'deposit', startDate: 1, user })
    investmentId = investment.id
  })

  afterEach(() => {
    db.delete(creditCardMovements).where(eq(creditCardMovements.user, user)).run()
    db.delete(creditCards).where(eq(creditCards.user, user)).run()
    db.delete(investmentTransactions).where(eq(investmentTransactions.user, user)).run()
    db.delete(investments).where(eq(investments.user, user)).run()
    db.delete(investmentSettings).where(eq(investmentSettings.user, user)).run()
    db.delete(transactionSplits).where(eq(transactionSplits.user, user)).run()
    db.delete(transactions).where(eq(transactions.user, user)).run()
    db.delete(categories).where(eq(categories.user, user)).run()
    db.delete(accounts).where(eq(accounts.user, user)).run()
    db.delete(users).where(eq(users.username, user)).run()
    closeTestDb(db)
  })

  it('creates, finds, lists, updates and deletes investments', () => {
    expect(repository.find(investmentId, user)?.name).toBe('Depósito')
    expect(repository.list(user)).toHaveLength(1)
    expect(repository.find(investmentId, 'another-user')).toBeUndefined()
    const updated = repository.updateInvestment(investmentId, user, { name: 'Fondo' })
    expect(updated?.name).toBe('Fondo')
    repository.deleteInvestment(investmentId, user)
    expect(repository.find(investmentId, user)).toBeUndefined()
  })

  it('stores, reads, updates and deletes investment operations', () => {
    const created = repository.addOperation({ investmentId, type: 'return_generated', amount: 20, date: 100, user })
    expect(repository.findOperation(created.id, investmentId, user)?.amount).toBe(20)
    expect(repository.operations(investmentId, user)).toHaveLength(1)
    expect(repository.findOperation(created.id, investmentId, 'other-user')).toBeUndefined()
    expect(repository.updateOperation(created.id, investmentId, user, { amount: 30 })?.amount).toBe(30)
    repository.deleteOperation(created.id, investmentId, user)
    expect(repository.findOperation(created.id, investmentId, user)).toBeUndefined()
  })

  it('reconciles account balances for linked non-computable investment movements', () => {
    db.update(accounts).set({ balance: 1000 }).where(eq(accounts.id, accountId)).run()
    const contributionTransaction = addTransaction('not_computable', categoryId, 500)
    const recoveryTransaction = addTransaction('not_computable', categoryId, 100)
    const collectedReturnTransaction = addTransaction('not_computable', categoryId, 50)

    const contribution = repository.addOperation({
      investmentId,
      type: 'contribution',
      amount: 500,
      date: 1000,
      transactionId: contributionTransaction,
      user
    })
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(500)

    const recovery = repository.addOperation({
      investmentId,
      type: 'capital_recovery',
      amount: 100,
      date: 1000,
      transactionId: recoveryTransaction,
      user
    })
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(600)

    const collectedReturn = repository.addOperation({
      investmentId,
      type: 'return_collected',
      amount: 50,
      date: 1000,
      transactionId: collectedReturnTransaction,
      user
    })
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(650)

    repository.updateOperation(contribution.id, investmentId, user, { amount: 400 })
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(750)

    repository.deleteOperation(recovery.id, investmentId, user)
    repository.deleteOperation(collectedReturn.id, investmentId, user)
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(600)
    expect(repository.findTransaction(recoveryTransaction, user)).toBeUndefined()
    expect(repository.findTransaction(collectedReturnTransaction, user)).toBeUndefined()

    repository.deleteOperation(contribution.id, investmentId, user)
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(1000)
    expect(repository.findTransaction(contributionTransaction, user)).toBeUndefined()
  })

  it('deletes linked movements and reverses their account impact when deleting an investment', () => {
    db.update(accounts).set({ balance: 500 }).where(eq(accounts.id, accountId)).run()
    const contributionTransaction = addTransaction('not_computable', categoryId, 500)
    repository.addOperation({
      investmentId,
      type: 'contribution',
      amount: 500,
      date: 1000,
      transactionId: contributionTransaction,
      user
    })
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(0)

    repository.deleteInvestment(investmentId, user)

    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(500)
    expect(repository.findTransaction(contributionTransaction, user)).toBeUndefined()
  })

  it('keeps legacy shared movements until their last linked operation is removed', () => {
    db.update(accounts).set({ balance: 1000 }).where(eq(accounts.id, accountId)).run()
    const movement = addTransaction('not_computable', categoryId, 100)
    const contribution = repository.addOperation({
      investmentId,
      type: 'contribution',
      amount: 60,
      date: 1000,
      transactionId: movement,
      user
    })
    const recovery = repository.addOperation({
      investmentId,
      type: 'capital_recovery',
      amount: 40,
      date: 1000,
      transactionId: movement,
      user
    })
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(980)

    repository.deleteOperation(contribution.id, investmentId, user)
    expect(repository.findTransaction(movement, user)).toBeDefined()
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(1040)

    repository.deleteOperation(recovery.id, investmentId, user)
    expect(repository.findTransaction(movement, user)).toBeUndefined()
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(1000)
  })

  it('does not adjust account balances for collected returns already recorded as income', () => {
    db.update(accounts).set({ balance: 100 }).where(eq(accounts.id, accountId)).run()
    const incomeTransaction = addTransaction('income', incomeCategoryId, 50)
    repository.addOperation({
      investmentId,
      type: 'return_collected',
      amount: 50,
      date: 1000,
      transactionId: incomeTransaction,
      user
    })
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(100)
  })

  it('reverses the account balance when deleting a linked income movement', () => {
    db.update(accounts).set({ balance: 150 }).where(eq(accounts.id, accountId)).run()
    const incomeTransaction = addTransaction('income', incomeCategoryId, 50)
    const operation = repository.addOperation({
      investmentId,
      type: 'return_collected',
      amount: 50,
      date: 1000,
      transactionId: incomeTransaction,
      user
    })

    repository.deleteOperation(operation.id, investmentId, user)

    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(100)
    expect(repository.findTransaction(incomeTransaction, user)).toBeUndefined()
  })


  it('preserves card settlement transactions when deleting a linked investment operation', () => {
    db.update(accounts).set({ balance: 150 }).where(eq(accounts.id, accountId)).run()
    const settlement = addTransaction('income', incomeCategoryId, 50)
    const cardId = generateId()
    db.insert(creditCards).values({ id: cardId, name: 'Tarjeta', accountId, user }).run()
    db.insert(creditCardMovements).values({
      id: generateId(),
      creditCardId: cardId,
      date: 1000,
      categoryId: incomeCategoryId,
      amount: 50,
      type: 'income',
      status: 'paid',
      paidAt: 1000,
      transactionId: settlement,
      tags: [],
      user
    }).run()
    const operation = repository.addOperation({
      investmentId,
      type: 'return_collected',
      amount: 50,
      date: 1000,
      transactionId: settlement,
      user
    })

    repository.deleteOperation(operation.id, investmentId, user)

    expect(repository.findTransaction(settlement, user)).toBeDefined()
    expect(db.select().from(creditCardMovements).get()?.transactionId).toBe(settlement)
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(150)
  })

  it('preserves card settlement transactions when deleting an investment', () => {
    db.update(accounts).set({ balance: 500 }).where(eq(accounts.id, accountId)).run()
    const settlement = addTransaction('not_computable', categoryId, 100)
    const cardId = generateId()
    db.insert(creditCards).values({ id: cardId, name: 'Tarjeta', accountId, user }).run()
    db.insert(creditCardMovements).values({
      id: generateId(),
      creditCardId: cardId,
      date: 1000,
      categoryId,
      amount: 100,
      type: 'expense',
      status: 'paid',
      paidAt: 1000,
      transactionId: settlement,
      tags: [],
      user
    }).run()
    repository.addOperation({
      investmentId,
      type: 'contribution',
      amount: 100,
      date: 1000,
      transactionId: settlement,
      user
    })

    repository.deleteInvestment(investmentId, user)

    expect(repository.findTransaction(settlement, user)).toBeDefined()
    expect(db.select().from(creditCardMovements).get()?.transactionId).toBe(settlement)
    expect(db.select().from(accounts).where(eq(accounts.id, accountId)).get()?.balance).toBe(500)
  })

  it('stores settings and updates an existing setting', () => {
    expect(repository.getSettings(user)).toBeUndefined()
    expect(repository.findCategory(categoryId, user)?.type).toBe('not_computable')
    expect(repository.findCategory(categoryId, 'another-user')).toBeUndefined()
    expect(repository.setSettings(categoryId, user)?.categoryId).toBe(categoryId)
    const replacement = generateId()
    db.insert(categories).values({ id: replacement, name: 'Otra', type: 'not_computable', budgetRuleClass: 'none', user }).run()
    expect(repository.setSettings(replacement, user)?.categoryId).toBe(replacement)
    expect(repository.getSettings(user)?.categoryId).toBe(replacement)
  })

  it('finds transactions and identifies split and linked movements', () => {
    const tx = addTransaction('not_computable', categoryId)
    expect(repository.findTransaction(tx, user)?.amount).toBe(100)
    expect(repository.findTransaction(tx, 'another-user')).toBeUndefined()
    expect(repository.hasSplits(tx, user)).toBe(false)
    db.insert(transactionSplits).values({ id: generateId(), transactionId: tx, categoryId, amount: 100, user }).run()
    expect(repository.hasSplits(tx, user)).toBe(true)
    repository.addOperation({
      investmentId,
      type: 'contribution',
      amount: 100,
      date: 1000,
      transactionId: tx,
      user
    })
    expect(repository.operationsByTransaction(tx, user)).toHaveLength(1)
  })

  it('returns only unlinked movements for investment operations', () => {
    const candidate = addTransaction('not_computable', categoryId)
    const wrongCategory = addTransaction('not_computable', incomeCategoryId)
    const split = addTransaction('not_computable', categoryId)
    const linked = addTransaction('not_computable', categoryId, 200)
    const income = addTransaction('income', incomeCategoryId)
    const exhausted = addTransaction('not_computable', categoryId)
    const linkedElsewhere = addTransaction('not_computable', categoryId)
    const otherInvestment = repository.create({ name: 'Otro', type: 'deposit', startDate: 1, user })
    db.insert(transactionSplits).values({ id: generateId(), transactionId: split, categoryId, amount: 100, user }).run()
    repository.addOperation({
      investmentId,
      type: 'contribution',
      amount: 100,
      date: 1000,
      transactionId: linked,
      user
    })
    repository.addOperation({
      investmentId,
      type: 'contribution',
      amount: 100,
      date: 1000,
      transactionId: exhausted,
      user
    })
    repository.addOperation({
      investmentId: otherInvestment.id,
      type: 'contribution',
      amount: 40,
      date: 1000,
      transactionId: linkedElsewhere,
      user
    })
    repository.setSettings(categoryId, user)

    const contributions = repository.matchingTransactions(investmentId, 'contribution', user)
    expect(contributions.map(row => row.id)).toContain(candidate)
    expect(contributions.map(row => row.id)).not.toContain(wrongCategory)
    expect(contributions.map(row => row.id)).not.toContain(split)
    expect(contributions.map(row => row.id)).not.toContain(linked)
    expect(contributions.map(row => row.id)).not.toContain(exhausted)
    expect(contributions.map(row => row.id)).not.toContain(linkedElsewhere)

    const returns = repository.matchingTransactions(investmentId, 'return_collected', user)
    expect(returns.map(row => row.id)).toContain(income)
    expect(returns.map(row => row.id)).not.toContain(linked)
    expect(returns.map(row => row.id)).not.toContain(exhausted)
    expect(returns.map(row => row.id)).not.toContain(linkedElsewhere)
    expect(returns.map(row => row.id)).toContain(candidate)
  })

  it('returns no capital candidates until a category is configured', () => {
    addTransaction('not_computable', categoryId)
    expect(repository.matchingTransactions(investmentId, 'contribution', user)).toEqual([])
  })

  it('returns eligible movements beyond the former 50-item limit', () => {
    let oldestId = ''
    for (let index = 0; index < 51; index++) {
      const id = addTransaction('income', incomeCategoryId, 100, index)
      if (index === 0) oldestId = id
    }

    const candidates = repository.matchingTransactions(investmentId, 'return_collected', user)
    expect(candidates).toHaveLength(51)
    expect(candidates.map(row => row.id)).toContain(oldestId)
  })
})
