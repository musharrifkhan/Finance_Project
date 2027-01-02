import bcrypt from 'bcryptjs';
import { asc, eq } from 'drizzle-orm';
import { db } from './index.js';
import { users } from './schema.js';

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.log('Use: node db/set-password.js email password(8+ characters)');
} else {
  const [user] = await db.select().from(users).orderBy(asc(users.id)).limit(1);
  await db.update(users)
    .set({ email, passwordHash: await bcrypt.hash(password, 10) })
    .where(eq(users.id, user.id));
  console.log('Login set for', email);
}
await db.$client.end();
