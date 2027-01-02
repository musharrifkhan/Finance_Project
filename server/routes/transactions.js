import { Router } from 'express';
import { z } from 'zod';
import { and, asc, count, desc, eq, ilike } from 'drizzle-orm';
import { db } from '../db/index.js';
import { transactions, categories } from '../db/schema.js';

const router = Router();
const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  search: z.string().optional(),
  category: z.coerce.number().int().optional(),
  sort: z.enum(['latest', 'oldest', 'highest', 'lowest']).default('latest'),
});
const sorts = {
  latest: desc(transactions.date),
  oldest: asc(transactions.date),
  highest: desc(transactions.amount),
  lowest: asc(transactions.amount),
};

router.get('/', async (req, res) => {
  const result = querySchema.safeParse(req.query);
  if (!result.success) return res.status(400).json({ error: 'Invalid query' });
  const { page, search, category, sort } = result.data;

  const where = and(
    eq(categories.userId, req.userId), // sirf is user ka data
    search ? ilike(transactions.merchant, `%${search}%`) : undefined,
    category ? eq(transactions.categoryId, category) : undefined,
  );
  const join = eq(transactions.categoryId, categories.id);

  const data = await db
    .select({
      id: transactions.id,
      merchant: transactions.merchant,
      amount: transactions.amount,
      date: transactions.date,
      category: categories.name,
    })
    .from(transactions)
    .innerJoin(categories, join)
    .where(where)
    .orderBy(sorts[sort], desc(transactions.id))
    .limit(10)
    .offset((page - 1) * 10);

  const [{ total }] = await db.select({ total: count() })
    .from(transactions).innerJoin(categories, join).where(where);

  res.json({ data, page, totalPages: Math.ceil(total / 10) });
});

export default router;