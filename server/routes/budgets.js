import { Router } from 'express';
import { z } from 'zod';
import { and, eq, gte, inArray, lt, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { budgets, categories, transactions } from '../db/schema.js';

const router = Router();
const limitAmount = z.number().int().positive();
const createSchema = z.object({ categoryId: z.number().int().positive(), limitAmount });
const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

// is user ki categories
const owned = (userId) => db.select({ id: categories.id }).from(categories).where(eq(categories.userId, userId));
const mine = (req) => and(eq(budgets.id, Number(req.params.id)), inArray(budgets.categoryId, owned(req.userId)));

router.get('/', async (req, res) => {
  const month = monthSchema.safeParse(req.query.month);
  if (!month.success) return res.status(400).json({ error: 'Invalid month' });

  const [y, m] = month.data.split('-').map(Number);
  const start = `${month.data}-01`;
  const end = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);

  res.json(await db
    .select({
      id: budgets.id,
      categoryId: budgets.categoryId,
      category: categories.name,
      limitAmount: budgets.limitAmount,
      spent: sql`coalesce(-sum(${transactions.amount}), 0)`.mapWith(Number),
    })
    .from(budgets)
    .innerJoin(categories, eq(budgets.categoryId, categories.id))
    .leftJoin(transactions, and(
      eq(transactions.categoryId, budgets.categoryId),
      lt(transactions.amount, 0),
      gte(transactions.date, start),
      lt(transactions.date, end),
    ))
    .where(eq(categories.userId, req.userId))
    .groupBy(budgets.id, categories.name)
    .orderBy(budgets.id));
});

router.get('/latest', async (req, res) => {
  const result = await db.execute(sql`
    SELECT id, category_id AS "categoryId", merchant, amount, date::text AS date
    FROM (
      SELECT t.*, ROW_NUMBER() OVER (
        PARTITION BY t.category_id ORDER BY t.date DESC, t.id DESC
      ) AS rn
      FROM transactions t
      JOIN budgets b ON b.category_id = t.category_id
      JOIN categories c ON c.id = t.category_id
      WHERE c.user_id = ${req.userId}
    ) ranked
    WHERE rn <= 3
    ORDER BY category_id, rn
  `);
  res.json(result.rows);
});

router.post('/', async (req, res) => {
  const body = createSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid data' });

  const ids = (await owned(req.userId)).map((c) => c.id);
  if (!ids.includes(body.data.categoryId)) return res.status(404).json({ error: 'Category not found' });

  const [row] = await db.insert(budgets).values(body.data).onConflictDoNothing().returning();
  if (!row) return res.status(409).json({ error: 'Budget already exists' });
  res.status(201).json(row);
});

router.put('/:id', async (req, res) => {
  const body = z.object({ limitAmount }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid data' });
  const [row] = await db.update(budgets).set(body.data).where(mine(req)).returning();
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

router.delete('/:id', async (req, res) => {
  await db.delete(budgets).where(mine(req));
  res.sendStatus(204);
});

export default router;