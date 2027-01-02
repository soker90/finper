import { and, desc, eq, lte } from 'drizzle-orm'
import { type DB, generateId, schema } from '@soker90/finper-db'

const { wealthAssetValuations } = schema

type ValuationInsert = Omit<typeof wealthAssetValuations.$inferInsert, 'id'>

export const createWealthValuationsRepository = (db: DB) => ({
  /**
   * Persists one observation per position and effective timestamp.
   * Existing observations are never overwritten: retries are idempotent and
   * corrections must be recorded with a new asOf timestamp.
   */
  createIfMissing: (data: ValuationInsert) => {
    db.insert(wealthAssetValuations)
      .values({ ...data, id: generateId() })
      .onConflictDoNothing()
      .run()

    return db.select()
      .from(wealthAssetValuations)
      .where(and(
        eq(wealthAssetValuations.user, data.user),
        eq(wealthAssetValuations.assetType, data.assetType),
        eq(wealthAssetValuations.assetId, data.assetId),
        eq(wealthAssetValuations.asOf, data.asOf)
      ))
      .get()!
  },

  createManyIfMissing: (items: ValuationInsert[]) => {
    if (items.length === 0) return []

    return db.transaction((tx) => items.map((data) => {
      tx.insert(wealthAssetValuations)
        .values({ ...data, id: generateId() })
        .onConflictDoNothing()
        .run()

      return tx.select()
        .from(wealthAssetValuations)
        .where(and(
          eq(wealthAssetValuations.user, data.user),
          eq(wealthAssetValuations.assetType, data.assetType),
          eq(wealthAssetValuations.assetId, data.assetId),
          eq(wealthAssetValuations.asOf, data.asOf)
        ))
        .get()!
    }))
  },

  findAtOrBefore: (user: string, asOf: number) => db.select()
    .from(wealthAssetValuations)
    .where(and(
      eq(wealthAssetValuations.user, user),
      lte(wealthAssetValuations.asOf, asOf)
    ))
    .orderBy(desc(wealthAssetValuations.asOf))
    .all(),

  findForPosition: (user: string, assetType: string, assetId: string) => db.select()
    .from(wealthAssetValuations)
    .where(and(
      eq(wealthAssetValuations.user, user),
      eq(wealthAssetValuations.assetType, assetType),
      eq(wealthAssetValuations.assetId, assetId)
    ))
    .orderBy(desc(wealthAssetValuations.asOf))
    .all()
})
