import { sqliteTable, text, real, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { users } from './users'
import { categories } from './categories'
import { transactions } from './transactions'

export const investments = sqliteTable('investments', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  startDate: integer('start_date').notNull(),
  status: text('status').notNull().default('active'),
  notes: text('notes'),
  user: text('user').notNull().references(() => users.username)
}, (table) => ({ userIdx: index('investments_user_idx').on(table.user) }))

export const investmentTransactions = sqliteTable('investment_transactions', {
  id: text('id').primaryKey(),
  investmentId: text('investment_id').notNull().references(() => investments.id, { onDelete: 'cascade' }),
  transactionId: text('transaction_id').references(() => transactions.id, { onDelete: 'set null' }),
  type: text('type').notNull(),
  amount: real('amount').notNull(),
  date: integer('date').notNull(),
  notes: text('notes'),
  user: text('user').notNull().references(() => users.username)
}, (table) => ({ investmentIdx: index('investment_transactions_investment_idx').on(table.investmentId), transactionIdx: index('investment_transactions_transaction_idx').on(table.transactionId), userIdx: index('investment_transactions_user_idx').on(table.user) }))

export const investmentSettings = sqliteTable('investment_settings', {
  id: text('id').primaryKey(),
  categoryId: text('category_id').notNull().references(() => categories.id),
  user: text('user').notNull().references(() => users.username)
}, (table) => ({ userIdx: uniqueIndex('investment_settings_user_idx').on(table.user) }))
