import express from 'express';
import transactionsRouter from './routes/transactions.js';
import potsRouter from './routes/pots.js'; 
// import overviewRouter from './routes/overview.js'; 
import billsRouter from './routes/bills.js';
import csvRouter from './routes/csv.js';
import overviewRouter from './routes/overview.js';
import { db } from './db/index.js';          
import { categories } from './db/schema.js';
import addRouter from './routes/addTransaction.js';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import rateLimit from 'express-rate-limit';
import authRouter, { requireAuth } from './routes/auth.js';
import { eq } from 'drizzle-orm';
import budgetsRouter from './routes/budgets.js'; // top pe, baaki imports ke saath
const app = express();
const PORT = process.env.PORT || 3001;
app.set('trust proxy', 1);
app.use(['/api/auth/login', '/api/auth/signup'], rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }));
app.use(express.json()); 
app.use(cookieParser());
app.use('/api/auth', authRouter);
app.use('/api', requireAuth); 
app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running' });
});
app.get('/api/about', (req, res) => {
  res.json({ name: 'Your Name', project: 'Finance Manager' });
});
app.use('/api/transactions', transactionsRouter); 
app.get('/api/categories', async (req, res) => {
  res.json(await db.select().from(categories).where(eq(categories.userId, req.userId)));
});
app.use('/api/pots', potsRouter); 
app.use('/api/overview', overviewRouter); 
app.use('/api/bills', billsRouter);  
app.use('/api/csv', csvRouter); 
app.use('/api/add', addRouter); 
app.use('/api/budgets', budgetsRouter); // app.use('/api/pots', ...) ke paas     
const dist = path.join(import.meta.dirname, '../client/dist');
app.use(express.static(dist));
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
  res.sendFile(path.join(dist, 'index.html'));
});
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
