import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api.js';

const sorts = {
  'Due date': (a, b) => a.dueDay - b.dueDay,
  Name: (a, b) => a.name.localeCompare(b.name),
  'Highest amount': (a, b) => b.amount - a.amount,
};

export default function Bills() {
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('Due date');
  const { data: bills = [], isError } = useQuery({ queryKey: ['bills'], queryFn: () => api('/api/bills') });

  const action = useMutation({
    mutationFn: ({ url, method, body }) => api(url, method, body),
    onSuccess: () => client.invalidateQueries({ queryKey: ['bills'] }),
  });

  const add = (e) => {
    e.preventDefault();
    const form = e.target;
    const body = {
      name: form.billName.value,
      amount: Math.round(Number(form.amount.value) * 100),
      dueDay: Number(form.dueDay.value),
    };
    action.mutate({ url: '/api/bills', method: 'POST', body }, { onSuccess: () => form.reset() });
  };

  const visible = bills
    .filter((b) => b.name.toLowerCase().includes(search.toLowerCase()))
    .sort(sorts[sort]);

  return (
    <main>
      <h1>Recurring Bills</h1>
      <form onSubmit={add}>
        <input name="billName" aria-label="Bill name" placeholder="Bill name" required />
        <input name="amount" type="number" min="1" step="0.01" aria-label="Amount" placeholder="Amount (₹)" required />
        <input name="dueDay" type="number" min="1" max="31" aria-label="Due day" placeholder="Due day (1-31)" style={{ width: 180 }} required />
        <button disabled={action.isPending}>Add bill</button>
        <p>{action.error?.message}</p>
      </form>

      <input aria-label="Search bills" placeholder="Search bills" value={search} onChange={(e) => setSearch(e.target.value)} />
      <select aria-label="Sort bills" value={sort} onChange={(e) => setSort(e.target.value)}>
        {Object.keys(sorts).map((s) => <option key={s}>{s}</option>)}
      </select>

      {isError && <p>Server not responding.</p>}
      <table>
        <thead><tr><th>Bill</th><th>Due day</th><th>Amount</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {visible.map((b) => (
            <tr key={b.id}>
              <td>{b.name}</td>
              <td>{b.dueDay}</td>
              <td>₹{b.amount / 100}</td>
              <td>{b.status}</td>
              <td>
                <button onClick={() => window.confirm('Delete bill?') && action.mutate({ url: `/api/bills/${b.id}`, method: 'DELETE' })}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}