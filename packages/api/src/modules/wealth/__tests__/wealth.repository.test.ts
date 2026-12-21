import { eq } from 'drizzle-orm'
import { schema, generateId, type DB } from '@soker90/finper-db'
import { createTestDb, closeTestDb } from '../../../../test/helpers/db'
import { generateUsername } from '../../../../test/generate-values'
import { createWealthRepository } from '../wealth.repository'

const { users, wealthSnapshots } = schema

describe('WealthRepository', () => {
  let db: DB
  let repository: ReturnType<typeof createWealthRepository>
  let user: string

  const createSnapshot = (overrides: Partial<typeof wealthSnapshots.$inferInsert> = {}) => ({
    user,
    periodKey: '2026-12',
    capturedAt: Date.now(),
    currency: 'EUR',
    liquidity: 1000,
    investmentValue: 500,
    investmentCapital: 450,
    investmentPendingReturns: 50,
    pensionValue: 200,
    stocksValue: 300,
    receivables: 100,
    debtsPayable: 50,
    loansPending: 150,
    creditCardDebt: 20,
    totalAssets: 2100,
    totalLiabilities: 220,
    netWorth: 1880,
    valuationComplete: true,
    breakdown: JSON.stringify({ investments: [], stockPositions: [] }),
    ...overrides
  })

  beforeEach(() => {
    db = createTestDb()
    repository = createWealthRepository(db)
    user = generateUsername()
    db.insert(users).values({
      id: generateId(),
      username: user,
      password: 'test-password',
      createdAt: new Date()
    }).run()
  })

  afterEach(() => closeTestDb(db))

  it('returns undefined when a period has not been captured', () => {
    expect(repository.findByPeriod(user, '2026-12')).toBeUndefined()
  })

  it('creates a snapshot and retrieves it by user and period', () => {
    const data = createSnapshot()
    const created = repository.createIfMissing(data)

    expect(created).toMatchObject(data)
    expect(created.id).toBeDefined()
    expect(repository.findByPeriod(user, '2026-12')).toEqual(created)
  })

  it('does not overwrite an existing monthly snapshot', () => {
    const first = repository.createIfMissing(createSnapshot({ liquidity: 1000 }))
    const second = repository.createIfMissing(createSnapshot({ liquidity: 9999, capturedAt: Date.now() + 1000 }))

    expect(second.id).toBe(first.id)
    expect(second.liquidity).toBe(1000)
    expect(second.capturedAt).toBe(first.capturedAt)
    expect(db.select().from(wealthSnapshots).where(eq(wealthSnapshots.user, user)).all()).toHaveLength(1)
  })

  it('returns snapshots ordered newest first and respects the requested limit', () => {
    repository.createIfMissing(createSnapshot({ periodKey: '2026-10', capturedAt: 1000 }))
    repository.createIfMissing(createSnapshot({ periodKey: '2026-11', capturedAt: 2000 }))
    repository.createIfMissing(createSnapshot({ periodKey: '2026-12', capturedAt: 3000 }))

    expect(repository.findHistory(user, 2).map(snapshot => snapshot.periodKey)).toEqual(['2026-12', '2026-11'])
  })

  it('keeps histories isolated between users', () => {
    const otherUser = generateUsername()
    db.insert(users).values({
      id: generateId(),
      username: otherUser,
      password: 'test-password',
      createdAt: new Date()
    }).run()
    repository.createIfMissing(createSnapshot())
    repository.createIfMissing(createSnapshot({ user: otherUser }))

    expect(repository.findHistory(user)).toHaveLength(1)
    expect(repository.findHistory(otherUser)).toHaveLength(1)
  })
})
