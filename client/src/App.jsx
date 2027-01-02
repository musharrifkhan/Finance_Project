import { BrowserRouter, Routes, Route, NavLink } from 'react-router';
import Overview from './pages/Overview.jsx';
import Transactions from './pages/Transactions.jsx';
import Budgets from './pages/Budgets.jsx';
import Pots from './pages/Pots.jsx';
import Bills from './pages/Bills.jsx'; 
import ImportExport from './pages/ImportExport.jsx'; 
export default function App() {
  return (
    <BrowserRouter>
      <nav>
        <NavLink to="/">Overview</NavLink>
        <NavLink to="/transactions">Transactions</NavLink>
        <NavLink to="/budgets">Budgets</NavLink>
        <NavLink to="/pots">Pots</NavLink>
        <NavLink to="/bills">Bills</NavLink>  
        <NavLink to="/data">Import</NavLink>  
      </nav>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/budgets" element={<Budgets />} />
        <Route path="/pots" element={<Pots />} />
        <Route path="/bills" element={<Bills />} />  
        <Route path="/data" element={<ImportExport />} />   
      </Routes>
    </BrowserRouter>
  );
}