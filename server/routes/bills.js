import { Router } from 'express';
import { z } from 'zod';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { recurringBills } from '../db/schema.js';

const router = Router();
const billSchema = z.object({
  name: z.string().trim().min(1),
  amount: z.number().int().positive().max(2000000000),
  dueDay: z.number().int().min(1).max(31),
});

router.get('/', async (req, res) => {
  const result = await db.execute(sql`
    SELECT b.id, b.name, b.amount, b.due_day AS "dueDay",
      CASE
        WHEN EXISTS (
          SELECT 1 FROM transactions t
          JOIN categories c ON c.id = t.category_id AND c.user_id = b.user_id
          WHERE lower(t.merchant) = lower(b.name) AND t.amount < 0
            AND date_trunc('month', t.date) = date_trunc('month', CURRENT_DATE)
        ) THEN 'Paid'
        WHEN d.due < CURRENT_DATE THEN 'Overdue'
        WHEN d.due <= CURRENT_DATE + 5 THEN 'Due soon'
        ELSE 'Upcoming'
      END AS status
    FROM recurring_bills b
    CROSS JOIN LATERAL (
      -- due day 31 ho aur month chhota ho, to last date lo
      SELECT least(
        date_trunc('month', CURRENT_DATE)::date + b.due_day - 1,
        (date_trunc('month', CURRENT_DATE) + interval '1 month - 1 day')::date
      ) AS due
    ) d
    WHERE b.user_id = ${req.userId}
  `);
  res.json(result.rows);
});

router.post('/', async (req, res) => {
  const body = billSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid data' });
  const [bill] = await db.insert(recurringBills).values({ ...body.data, userId: req.userId }).returning();
  res.status(201).json(bill);
});

router.delete('/:id', async (req, res) => {
  await db.delete(recurringBills).where(and(eq(recurringBills.id, Number(req.params.id)), eq(recurringBills.userId, req.userId)));
  res.sendStatus(204);
});

export default router;