import { Router } from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../db/index.js';

const router = Router();
const rows = async (query) => (await db.execute(query)).rows;

router.get('/', async (req, res) => {
  // is user ke transactions
  const mine = sql`
    SELECT t.amount, t.date, c.name FROM transactions t
    JOIN categories c ON c.id = t.category_id
    WHERE c.user_id = ${req.userId}
  `;

  const [totals] = await rows(sql`
    SELECT
      (SELECT coalesce(sum(balance), 0) FROM accounts WHERE user_id = ${req.userId})::float / 100 AS balance,
      (SELECT coalesce(sum(saved), 0) FROM pots WHERE user_id = ${req.userId})::float / 100 AS saved
  `);

  const monthly = await rows(sql`
    WITH mine AS (${mine})
    SELECT to_char(date, 'YYYY-MM') AS month,
      coalesce(sum(amount) FILTER (WHERE amount > 0), 0)::float / 100 AS income,
      coalesce(-sum(amount) FILTER (WHERE amount < 0), 0)::float / 100 AS expense
    FROM mine
    GROUP BY month
    ORDER BY month
  `);

  const byCategory = await rows(sql`
    WITH mine AS (${mine})
    SELECT name, -sum(amount)::float / 100 AS value
    FROM mine
    WHERE amount < 0
      AND date_trunc('month', date) = (SELECT date_trunc('month', max(date)) FROM mine)
    GROUP BY name
    ORDER BY value DESC
  `);

  res.json({ ...totals, monthly, byCategory });
});

export default router;