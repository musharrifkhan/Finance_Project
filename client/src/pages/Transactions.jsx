import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import AddTransaction from './AddTransaction.jsx';
async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}

export default function Transactions() {
  const [filters, setFilters] = useState({ page: 1, search: '', category: '', sort: 'latest' });
  const params = new URLSearchParams(filters).toString();

  const { data, isPending, isError } = useQuery({
    queryKey: ['transactions', filters],
    queryFn: () => getJSON(`/api/transactions?${params}`),
    placeholderData: keepPreviousData,
  });
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => getJSON('/api/categories'),
  });

  // filter badle to page 1 pe wapas
  const update = (key) => (e) =>
    setFilters({ ...filters, page: 1, [key]: e.target.value });
  const goTo = (page) => setFilters({ ...filters, page });

  return (
    <main>
      <h1>Transactions</h1>
      <AddTransaction />      
      <input aria-label="Search" placeholder="Search merchant" value={filters.search} onChange={update('search')} />
      <select aria-label="Category" value={filters.category} onChange={update('category')}>
        <option value="">All categories</option>
        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <select aria-label="Sort" value={filters.sort} onChange={update('sort')}>
        {['latest', 'oldest', 'highest', 'lowest'].map((s) => <option key={s}>{s}</option>)}
      </select>

      {isPending && <p>Loading...</p>}
      {isError && <p>Something went wrong</p>}
      {data && (
        <>
          <table>
            <thead><tr><th>Merchant</th><th>Category</th><th>Date</th><th>Amount</th></tr></thead>
            <tbody>
              {data.data.map((t) => (
                <tr key={t.id}>
                  <td>{t.merchant}</td>
                  <td>{t.category}</td>
                  <td>{t.date}</td>
                  <td>₹{(t.amount / 100).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button disabled={filters.page === 1} onClick={() => goTo(filters.page - 1)}>Previous</button>
          <span> Page {filters.page} / {data.totalPages || 1} </span>
          <button disabled={filters.page >= data.totalPages} onClick={() => goTo(filters.page + 1)}>Next</button>
        </>
      )}
    </main>
  );
}