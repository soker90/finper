import { sqliteTable, text, real, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core'
import { users } from './users'

/**
 * Immutable monthly wealth snapshots.
 *
 * periodKey identifies the month in which the snapshot was first captured;
 * capturedAt always records the real capture time (not a synthetic month end).
 */
export const wealthSnapshots = sqliteTable('wealth_snapshots', {
  id: text('id').primaryKey(),
  user: text('user').notNull().references(() => users.username),
  periodKey: text('period_key').notNull(),
  capturedAt: integer('captured_at').notNull(),
  currency: text('currency').notNull().default('EUR'),
  liquidity: real('liquidity').notNull(),
  investmentValue: real('investment_value').notNull(),
  investmentCapital: real('investment_capital').notNull(),
  investmentPendingReturns: real('investment_pending_returns').notNull(),
  pensionValue: real('pension_value').notNull(),
  stocksValue: real('stocks_value'),
  receivables: real('receivables').notNull(),
  debtsPayable: real('debts_payable').notNull(),
  loansPending: real('loans_pending').notNull(),
  creditCardDebt: real('credit_card_debt').notNull(),
  totalAssets: real('total_assets').notNull(),
  totalLiabilities: real('total_liabilities').notNull(),
  netWorth: real('net_worth'),
  valuationComplete: integer('valuation_complete', { mode: 'boolean' }).notNull().default(true),
  breakdown: text('breakdown').notNull()
}, (table) => ({
  userPeriodUnique: uniqueIndex('wealth_snapshots_user_period_unique').on(table.user, table.periodKey),
  userCapturedIdx: index('wealth_snapshots_user_captured_idx').on(table.user, table.capturedAt)
}))
