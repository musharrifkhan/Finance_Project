import { Router } from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../db/index.js';

const router = Router();
const rows = async (query) => (await db.execute(query)).rows;

router.get('/', async (req, res) => {
  const [totals] = await rows(sql`
    SELECT
      (SELECT coalesce(sum(balance), 0) FROM accounts)::float / 100 AS balance,
      (SELECT coalesce(sum(saved), 0) FROM pots)::float / 100 AS saved
  `);

  const monthly = await rows(sql`
    SELECT to_char(date, 'YYYY-MM') AS month,
      coalesce(sum(amount) FILTER (WHERE amount > 0), 0)::float / 100 AS income,
      coalesce(-sum(amount) FILTER (WHERE amount < 0), 0)::float / 100 AS expense
    FROM transactions
    GROUP BY month
    ORDER BY month
  `);

  const byCategory = await rows(sql`
    SELECT c.name, -sum(t.amount)::float / 100 AS value
    FROM transactions t
    JOIN categories c ON c.id = t.category_id
    WHERE t.amount < 0
      AND date_trunc('month', t.date) =
          (SELECT date_trunc('month', max(date)) FROM transactions)
    GROUP BY c.name
    ORDER BY value DESC
  `);

  res.json({ ...totals, monthly, byCategory });
});

export default router;