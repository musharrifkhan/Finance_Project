import { Router } from 'express';
import { z } from 'zod';
import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { pots, accounts, users } from '../db/schema.js';

const router = Router();
const potSchema = z.object({ name: z.string().trim().min(1), target: z.number().int().positive().max(2000000000) });
const moneySchema = z.object({ amount: z.number().int().min(-2000000000).max(2000000000) });
const mainAccount = (tx) => tx.select().from(accounts).orderBy(asc(accounts.id)).limit(1).for('update');

router.get('/', async (req, res) => {
  const [account] = await db.select().from(accounts).orderBy(asc(accounts.id)).limit(1);
  res.json({ balance: account.balance, pots: await db.select().from(pots).orderBy(pots.id) });
});

router.post('/', async (req, res) => {
  const body = potSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid data' });
  const [user] = await db.select().from(users).limit(1);
  const [pot] = await db.insert(pots).values({ ...body.data, userId: user.id }).returning();
  res.status(201).json(pot);
});

router.put('/:id', async (req, res) => {
  const body = potSchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid data' });
  const [pot] = await db.update(pots).set(body.data).where(eq(pots.id, Number(req.params.id))).returning();
  if (!pot) return res.status(404).json({ error: 'Not found' });
  res.json(pot);
});

router.post('/:id/money', async (req, res) => {
  const body = moneySchema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Invalid amount' });
  const { amount } = body.data; // + add, - withdraw

  const error = await db.transaction(async (tx) => {
    const [account] = await mainAccount(tx);
    const [pot] = await tx.select().from(pots).where(eq(pots.id, Number(req.params.id))).for('update');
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
    const [account] = await mainAccount(tx);
    const [pot] = await tx.delete(pots).where(eq(pots.id, Number(req.params.id))).returning();
    if (pot) await tx.update(accounts).set({ balance: account.balance + pot.saved }).where(eq(accounts.id, account.id));
  });
  res.sendStatus(204);
});

export default router;
