import { BrowserRouter, Routes, Route, Link } from 'react-router';
import Transactions from './pages/Transactions.jsx';
import Budgets from './pages/Budgets.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <nav><Link to="/">Transactions</Link> | <Link to="/budgets">Budgets</Link></nav>
      <Routes>
        <Route path="/" element={<Transactions />} />
        <Route path="/budgets" element={<Budgets />} />
      </Routes>
    </BrowserRouter>
  );
}