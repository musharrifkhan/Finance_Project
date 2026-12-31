import express from 'express';

const app = express();
const PORT = 3001; 

app.use(express.json()); 

app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running' });
});

app.listen(PORT, () => console.log(`http://localhost:${PORT}`));