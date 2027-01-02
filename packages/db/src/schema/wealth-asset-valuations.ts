import { sqliteTable, text, integer, real, uniqueIndex, index } from 'drizzle-orm/sqlite-core'
import { users } from './users'

/**
 * Point-in-time valuations for individual balance-sheet positions.
 *
 * A valuation records both the financial effective time (asOf) and the time
 * Finper actually observed it (capturedAt). Rows are append-only by convention:
 * a later observation creates a new row instead of rewriting history.
 */
export const wealthAssetValuations = sqliteTable('wealth_asset_valuations', {
  id: text('id').primaryKey(),
  user: text('user').notNull().references(() => users.username),
  assetType: text('asset_type').notNull(),
  assetId: text('asset_id').notNull(),
  asOf: integer('as_of').notNull(),
  capturedAt: integer('captured_at').notNull(),
  value: real('value'),
  currency: text('currency').notNull(),
  source: text('source').notNull(),
  status: text('status').notNull().default('available'),
  metadata: text('metadata').notNull().default('{}')
}, (table) => ({
  positionAsOfUnique: uniqueIndex('wealth_asset_valuations_position_as_of_unique')
    .on(table.user, table.assetType, table.assetId, table.asOf),
  userAsOfIdx: index('wealth_asset_valuations_user_as_of_idx').on(table.user, table.asOf),
  userCapturedIdx: index('wealth_asset_valuations_user_captured_idx').on(table.user, table.capturedAt)
}))
