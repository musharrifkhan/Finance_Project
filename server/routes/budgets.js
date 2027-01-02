import { Router } from 'express';
import { z } from 'zod';
import { and, eq, gte, lt, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { budgets, categories, transactions } from '../db/schema.js';

const router = Router();
const limitAmount = z.number().int().positive();
const createSchema = z.object({ categoryId: z.number().int().positive(), limitAmount });
const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

router.get('/', async (req, res) => {
  const month = monthSchema.safeParse(req.query.month);
  if (!month.success) return res.status(400).json({ error: 'Invalid month' });

  const [y, m] = month.data.split('-').map(Number);
  const start = `${month.data}-01`;
  const end = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10); // agla mahina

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
    .groupBy(budgets.id, categories.name)
    .orderBy(budgets.id));
});

router.post('/', async (req, res) => {
  const body = createSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid data' });

  const [row] = await db.insert(budgets).values(body.data).onConflictDoNothing().returning();
  if (!row) return res.status(409).json({ error: 'Budget already exists' });
  res.status(201).json(row);
});

router.put('/:id', async (req, res) => {
  const body = z.object({ limitAmount }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid data' });

  const [row] = await db.update(budgets).set(body.data)
    .where(eq(budgets.id, Number(req.params.id))).returning();
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

router.delete('/:id', async (req, res) => {
  await db.delete(budgets).where(eq(budgets.id, Number(req.params.id)));
  res.sendStatus(204);
});
router.get('/latest', async (req, res) => {
  const result = await db.execute(sql`
    SELECT id, category_id AS "categoryId", merchant, amount, date::text AS date
    FROM (
      SELECT t.*, ROW_NUMBER() OVER (
        PARTITION BY t.category_id
        ORDER BY t.date DESC, t.id DESC
      ) AS rn
      FROM transactions t
      JOIN budgets b ON b.category_id = t.category_id
    ) ranked
    WHERE rn <= 3
    ORDER BY category_id, rn
  `);
  res.json(result.rows);
});

export default router;
