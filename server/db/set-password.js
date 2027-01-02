import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from './index.js';
import { users } from './schema.js';

const password = process.argv[2];
if (!password || password.length < 8) {
  console.log('Password kam se kam 8 characters ka do');
} else {
  await db.update(users)
    .set({ passwordHash: await bcrypt.hash(password, 10) })
    .where(eq(users.email, 'demo@example.com'));
  console.log('Password set');
}
await db.$client.end();