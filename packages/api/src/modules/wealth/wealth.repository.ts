import { and, desc, eq } from 'drizzle-orm'
import { type DB, generateId, schema } from '@soker90/finper-db'

const { wealthSnapshots } = schema

export const createWealthRepository = (db: DB) => ({
  findByPeriod: (user: string, periodKey: string) => db.select()
    .from(wealthSnapshots)
    .where(eq(wealthSnapshots.user, user))
    .all()
    .find(snapshot => snapshot.periodKey === periodKey),

  createIfMissing: (data: Omit<typeof wealthSnapshots.$inferInsert, 'id'>) => {
    db.insert(wealthSnapshots)
      .values({ ...data, id: generateId() })
      .onConflictDoNothing()
      .run()

    return db.select()
      .from(wealthSnapshots)
      .where(eq(wealthSnapshots.user, data.user))
      .all()
      .find(snapshot => snapshot.periodKey === data.periodKey)!
  },

  findHistory: (user: string, limit = 36) => db.select()
    .from(wealthSnapshots)
    .where(eq(wealthSnapshots.user, user))
    .orderBy(desc(wealthSnapshots.capturedAt))
    .limit(limit)
    .all()
})
