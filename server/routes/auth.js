import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users, accounts, categories } from '../db/schema.js';

const router = Router();
const schema = z.object({ email: z.email(), password: z.string().min(8).max(72) });
const cookie = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' };

export function requireAuth(req, res, next) {
  try {
    req.userId = jwt.verify(req.cookies.token, process.env.JWT_SECRET).userId;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}

function startSession(res, user) {
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { ...cookie, maxAge: 7 * 24 * 60 * 60 * 1000 }).json({ email: user.email });
}

router.post('/signup', async (req, res) => {
  const body = schema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Enter a valid email and 8+ character password' });
  const { email, password } = body.data;
  const passwordHash = await bcrypt.hash(password, 10);

  // user, account aur categories: ya sab banein, ya kuch nahi
  const user = await db.transaction(async (tx) => {
    const [row] = await tx.insert(users).values({ email, passwordHash }).onConflictDoNothing().returning();
    if (!row) return null;
    await tx.insert(accounts).values({ userId: row.id, name: 'Main' });
    await tx.insert(categories).values(
      ['Food', 'Travel', 'Shopping', 'Bills', 'Entertainment', 'Income'].map((name) => ({ userId: row.id, name }))
    );
    return row;
  });

  if (!user) return res.status(409).json({ error: 'This email already has an account' });
  startSession(res, user);
});

router.post('/login', async (req, res) => {
  const body = schema.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Enter a valid email and 8+ character password' });

  const [user] = await db.select().from(users).where(eq(users.email, body.data.email));
  const ok = user && (await bcrypt.compare(body.data.password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Wrong email or password' });

  startSession(res, user);
});

router.post('/logout', (req, res) => res.clearCookie('token', cookie).sendStatus(204));
router.get('/me', requireAuth, (req, res) => res.json({ userId: req.userId }));

export default router;