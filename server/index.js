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
import authRouter, { requireAuth } from './routes/auth.js';
import { eq } from 'drizzle-orm';
const app = express();
const PORT = 3001; 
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
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));