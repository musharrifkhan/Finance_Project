import { Router } from 'express';
import { z } from 'zod';
import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { accounts, transactions, budgets, categories } from '../db/schema.js';

const router = Router();
const schema = z.object({
  merchant: z.string().trim().min(1),
  categoryId: z.number().int().positive(),
  amount: z.number().int().min(-2000000000).max(2000000000).refine((n) => n !== 0),
  date: z.iso.date(),
});

// is merchant ke liye sabse zyada use hui category
router.get('/suggest', async (req, res) => {
  const merchant = String(req.query.merchant ?? '').trim();
  const { rows } = await db.execute(sql`
    SELECT t.category_id AS "categoryId" FROM transactions t
    JOIN categories c ON c.id = t.category_id
    WHERE c.user_id = ${req.userId} AND lower(t.merchant) = lower(${merchant})
    GROUP BY t.category_id ORDER BY count(*) DESC LIMIT 1
  `);
  res.json({ categoryId: rows[0]?.categoryId ?? null });
});

router.post('/', async (req, res) => {
  const body = schema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid data' });
  const { categoryId, amount, date } = body.data;

  const [own] = await db.select().from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, req.userId)));
  if (!own) return res.status(404).json({ error: 'Category not found' });

  await db.transaction(async (tx) => {
    const [account] = await tx.select().from(accounts).where(eq(accounts.userId, req.userId)).orderBy(asc(accounts.id)).limit(1).for('update');
    await tx.insert(transactions).values({ ...body.data, accountId: account.id });
    await tx.update(accounts).set({ balance: sql`${accounts.balance} + ${amount}` }).where(eq(accounts.id, account.id));
  });

  // budget alert: 80% ya usse zyada
  let alert = null;
  const [budget] = await db.select().from(budgets).where(eq(budgets.categoryId, categoryId));
  if (budget && amount < 0) {
    const { rows } = await db.execute(sql`
      SELECT coalesce(-sum(amount), 0)::float AS spent FROM transactions
      WHERE category_id = ${categoryId} AND amount < 0
        AND date_trunc('month', date) = date_trunc('month', ${date}::date)
    `);
    const percent = Math.round((rows[0].spent / budget.limitAmount) * 100);
    if (percent >= 80) alert = `Budget alert: ${percent}% used this month.`;
  }
  res.status(201).json({ alert });
});

export default router;