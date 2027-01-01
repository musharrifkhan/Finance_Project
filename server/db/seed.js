import { db } from './index.js';
import { users, accounts, categories, transactions } from './schema.js';

const existing = await db.select().from(users).limit(1);

if (existing.length === 0) {
  const [user] = await db.insert(users)
    .values({ email: 'demo@example.com', passwordHash: 'temp' })
    .returning();

  const [account] = await db.insert(accounts)
    .values({ userId: user.id, name: 'Main', balance: 5000000 })
    .returning();

  const cats = await db.insert(categories)
    .values(['Food', 'Travel', 'Shopping'].map((name) => ({ userId: user.id, name })))
    .returning();

  const merchants = ['Swiggy', 'Uber', 'Amazon'];

  await db.insert(transactions).values(
    Array.from({ length: 30 }, (_, i) => ({
      accountId: account.id,
      categoryId: cats[i % 3].id,
      merchant: merchants[i % 3],
      amount: -(100 + i * 10) * 100,
      date: `2026-12-${String(i + 1).padStart(2, '0')}`,
    }))
  );
  console.log('Seed done');
}

await db.$client.end();