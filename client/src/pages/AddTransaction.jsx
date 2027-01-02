import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api.js';

const today = () => new Date().toLocaleDateString('en-CA');
const empty = () => ({ merchant: '', categoryId: '', amount: '', type: 'expense', date: today() });

export default function AddTransaction() {
  const client = useQueryClient();
  const [form, setForm] = useState(empty);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const merchant = form.merchant.trim();

  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: () => api('/api/categories') });
  const { data: suggestion } = useQuery({
    queryKey: ['suggest', merchant],
    queryFn: () => api(`/api/add/suggest?merchant=${encodeURIComponent(merchant)}`),
    enabled: merchant.length > 1,
  });

  const categoryId = form.categoryId || suggestion?.categoryId || '';

  const save = useMutation({
    mutationFn: () => api('/api/add', 'POST', {
      merchant,
      categoryId: Number(categoryId),
      amount: Math.round(Number(form.amount) * 100) * (form.type === 'expense' ? -1 : 1),
      date: form.date,
    }),
    onSuccess: () => { setForm(empty()); client.invalidateQueries(); },
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <input aria-label="Merchant" placeholder="Merchant" value={form.merchant} onChange={set('merchant')} required />
      <select aria-label="Category" value={categoryId} onChange={set('categoryId')} required>
        <option value="">Select category</option>
        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <input type="number" min="0.01" step="0.01" aria-label="Amount" placeholder="Amount (₹)" value={form.amount} onChange={set('amount')} required />
      <select aria-label="Type" value={form.type} onChange={set('type')}>
        <option value="expense">Expense</option>
        <option value="income">Income</option>
      </select>
      <input type="date" aria-label="Date" value={form.date} onChange={set('date')} required />
      <button disabled={save.isPending}>Add transaction</button>
      <p role="status">{save.error?.message || save.data?.alert}</p>
    </form>
  );
}
