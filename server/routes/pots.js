import { Router } from 'express';
import { z } from 'zod';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { pots, accounts } from '../db/schema.js';

const router = Router();
const potSchema = z.object({ name: z.string().trim().min(1), target: z.number().int().positive().max(2000000000) });
const moneySchema = z.object({ amount: z.number().int().min(-2000000000).max(2000000000) });

const myAccount = (tx, userId) =>
  tx.select().from(accounts).where(eq(accounts.userId, userId)).orderBy(asc(accounts.id)).limit(1);
const myPot = (req) => and(eq(pots.id, Number(req.params.id)), eq(pots.userId, req.userId));

router.get('/', async (req, res) => {
  const [account] = await myAccount(db, req.userId);
  const list = await db.select().from(pots).where(eq(pots.userId, req.userId)).orderBy(pots.id);
  res.json({ balance: account?.balance ?? 0, pots: list });
});

router.post('/', async (req, res) => {
  const body = potSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid data' });
  const [pot] = await db.insert(pots).values({ ...body.data, userId: req.userId }).returning();
  res.status(201).json(pot);
});

router.put('/:id', async (req, res) => {
  const body = potSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid data' });
  const [pot] = await db.update(pots).set(body.data).where(myPot(req)).returning();
  if (!pot) return res.status(404).json({ error: 'Not found' });
  res.json(pot);
});

router.post('/:id/money', async (req, res) => {
  const body = moneySchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid amount' });
  const { amount } = body.data;

  const error = await db.transaction(async (tx) => {
    const [account] = await myAccount(tx, req.userId).for('update');
    const [pot] = await tx.select().from(pots).where(myPot(req)).for('update');
    if (!pot) return 'Pot not found';
    if (amount > account.balance) return 'Not enough balance';
    if (pot.saved + amount < 0) return 'Not enough money in pot';

    await tx.update(accounts).set({ balance: account.balance - amount }).where(eq(accounts.id, account.id));
    await tx.update(pots).set({ saved: pot.saved + amount }).where(eq(pots.id, pot.id));
  });

  if (error) return res.status(400).json({ error });
  res.sendStatus(204);
});

router.delete('/:id', async (req, res) => {
  await db.transaction(async (tx) => {
    const [account] = await myAccount(tx, req.userId).for('update');
    const [pot] = await tx.delete(pots).where(myPot(req)).returning();
    if (pot) await tx.update(accounts).set({ balance: account.balance + pot.saved }).where(eq(accounts.id, account.id));
  });
  res.sendStatus(204);
});

export default router;