import express from 'express';
import transactionsRouter from './routes/transactions.js';
const app = express();
const PORT = 3001; 
app.use(express.json()); 
app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running' });
});
app.get('/api/about', (req, res) => {
  res.json({ name: 'Your Name', project: 'Finance Manager' });
});
app.use('/api/transactions', transactionsRouter); 
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));