import { Router } from 'express';
import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { asc, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { accounts, categories, transactions } from '../db/schema.js';

const router = Router();
const rowSchema = z.object({
  date: z.iso.date(),
  merchant: z.string().trim().min(1),
  category: z.string().trim().min(1),
  amount: z.string().trim().regex(/^-?\d{1,7}(\.\d{1,2})?$/),
});

router.post('/import', async (req, res) => {
  let records;
  try {
    records = parse(req.body.csv, { columns: true, skip_empty_lines: true, trim: true, bom: true });
  } catch {
    return res.status(400).json({ error: 'Could not read this CSV' });
  }

  const results = records.map((r) => rowSchema.safeParse(r));
  const bad = results.flatMap((r, i) => (r.success ? [] : [i + 2])); // row 1 = header
  if (!records.length || bad.length) {
    return res.status(400).json({ error: bad.length ? `Fix these rows: ${bad.slice(0, 10).join(', ')}` : 'File is empty' });
  }

  const summary = await db.transaction(async (tx) => {
    const [account] = await tx.select().from(accounts).where(eq(accounts.userId, req.userId)).orderBy(asc(accounts.id)).limit(1).for('update');
    const cats = await tx.select().from(categories).where(eq(categories.userId, account.userId));
    const ids = new Map(cats.map((c) => [c.name.toLowerCase(), c.id]));

    const key = (t) => `${t.date}|${t.merchant.toLowerCase()}|${t.amount}`;
    const old = await tx.select().from(transactions).where(eq(transactions.accountId, account.id));
    const seen = new Set(old.map(key));

    const fresh = [];
    let total = 0;
    for (const { data } of results) {
      const row = { date: data.date, merchant: data.merchant, amount: Math.round(Number(data.amount) * 100) };
      if (seen.has(key(row))) continue; // duplicate skip

      const name = data.category.toLowerCase();
      if (!ids.has(name)) {
        const [cat] = await tx.insert(categories).values({ userId: account.userId, name: data.category }).returning();
        ids.set(name, cat.id);
      }
      fresh.push({ ...row, accountId: account.id, categoryId: ids.get(name) });
      total += row.amount;
    }

    if (fresh.length) {
      await tx.insert(transactions).values(fresh);
      await tx.update(accounts).set({ balance: sql`${accounts.balance} + ${total}` }).where(eq(accounts.id, account.id));
    }
    return { added: fresh.length, skipped: results.length - fresh.length };
  });

  res.json(summary);
});

// quotes escape karo, aur Excel formulas ko block karo
const cell = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;

router.get('/export', async (req, res) => {
  const rows = await db
    .select({ date: transactions.date, merchant: transactions.merchant, category: categories.name, amount: transactions.amount })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(eq(categories.userId, req.userId))
    .orderBy(asc(transactions.date));

  const lines = rows.map((r) => [r.date, cell(r.merchant), cell(r.category), (r.amount / 100).toFixed(2)].join(','));
  res.attachment('transactions.csv').send(['date,merchant,category,amount', ...lines].join('\n'));
});

export default router;