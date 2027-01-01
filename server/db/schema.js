import { pgTable, integer, text, date, unique } from 'drizzle-orm/pg-core';

const id = () => integer('id').primaryKey().generatedAlwaysAsIdentity();
const userId = () => integer('user_id').notNull().references(() => users.id);

export const users = pgTable('users', {
  id: id(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
});

export const accounts = pgTable('accounts', {
  id: id(),
  userId: userId(),
  name: text('name').notNull(),
  balance: integer('balance').notNull().default(0),
});

export const categories = pgTable('categories', {
  id: id(),
  userId: userId(),
  name: text('name').notNull(),
}, (t) => [unique().on(t.userId, t.name)]);

export const transactions = pgTable('transactions', {
  id: id(),
  accountId: integer('account_id').notNull().references(() => accounts.id),
  categoryId: integer('category_id').notNull().references(() => categories.id),
  merchant: text('merchant').notNull(),
  amount: integer('amount').notNull(),
  date: date('date').notNull(),
});

export const budgets = pgTable('budgets', {
  id: id(),
  categoryId: integer('category_id').notNull().unique().references(() => categories.id),
  limitAmount: integer('limit_amount').notNull(),
  period: text('period').notNull().default('monthly'),
});

export const pots = pgTable('pots', {
  id: id(),
  userId: userId(),
  name: text('name').notNull(),
  target: integer('target').notNull(),
  saved: integer('saved').notNull().default(0),
});

export const recurringBills = pgTable('recurring_bills', {
  id: id(),
  userId: userId(),
  name: text('name').notNull(),
  amount: integer('amount').notNull(),
  dueDay: integer('due_day').notNull(),
});