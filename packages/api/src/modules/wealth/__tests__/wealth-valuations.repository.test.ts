import { eq } from 'drizzle-orm'
import { schema, generateId, type DB } from '@soker90/finper-db'
import { createTestDb, closeTestDb } from '../../../../test/helpers/db'
import { generateUsername } from '../../../../test/generate-values'
import { createWealthValuationsRepository } from '../wealth-valuations.repository'

const { users, wealthAssetValuations } = schema

describe('WealthValuationsRepository', () => {
  let db: DB
  let repository: ReturnType<typeof createWealthValuationsRepository>
  let user: string

  const createValuation = (overrides: Partial<typeof wealthAssetValuations.$inferInsert> = {}) => ({
    user,
    assetType: 'account',
    assetId: 'checking',
    asOf: 1_798_761_600_000,
    capturedAt: 1_798_761_601_000,
    value: 1250,
    currency: 'EUR',
    source: 'finper',
    status: 'available',
    metadata: '{}',
    ...overrides
  })

  beforeEach(() => {
    db = createTestDb()
    repository = createWealthValuationsRepository(db)
    user = generateUsername()
    db.insert(users).values({
      id: generateId(),
      username: user,
      password: 'test-password',
      createdAt: new Date()
    }).run()
  })

  afterEach(() => closeTestDb(db))

  it('stores a valuation with separate effective and capture timestamps', () => {
    const data = createValuation()
    const saved = repository.createIfMissing(data)

    expect(saved).toMatchObject(data)
    expect(saved.id).toBeDefined()
    expect(saved.asOf).not.toBe(saved.capturedAt)
  })

  it('does not overwrite a valuation when the same position and asOf are retried', () => {
    const first = repository.createIfMissing(createValuation())
    const retry = repository.createIfMissing(createValuation({
      value: 9999,
      capturedAt: first.capturedAt + 5000
    }))

    expect(retry.id).toBe(first.id)
    expect(retry.value).toBe(1250)
    expect(db.select().from(wealthAssetValuations).where(eq(wealthAssetValuations.user, user)).all()).toHaveLength(1)
  })

  it('stores different positions and dates independently', () => {
    repository.createManyIfMissing([
      createValuation(),
      createValuation({ assetId: 'savings', value: 2000 }),
      createValuation({ asOf: 1_799_020_800_000, value: 1300 })
    ])

    expect(db.select().from(wealthAssetValuations).where(eq(wealthAssetValuations.user, user)).all()).toHaveLength(3)
  })

  it('returns all observations at or before a cutoff, newest first', () => {
    repository.createManyIfMissing([
      createValuation({ asOf: 1000 }),
      createValuation({ asOf: 2000 }),
      createValuation({ asOf: 3000 })
    ])

    expect(repository.findAtOrBefore(user, 2500).map(row => row.asOf)).toEqual([2000, 1000])
  })

  it('isolates valuation history by user', () => {
    const otherUser = generateUsername()
    db.insert(users).values({
      id: generateId(),
      username: otherUser,
      password: 'test-password',
      createdAt: new Date()
    }).run()

    repository.createIfMissing(createValuation())
    repository.createIfMissing(createValuation({ user: otherUser }))

    expect(repository.findForPosition(user, 'account', 'checking')).toHaveLength(1)
    expect(repository.findForPosition(otherUser, 'account', 'checking')).toHaveLength(1)
  })
})
