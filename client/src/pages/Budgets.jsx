import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '../api.js';

const schema = z.object({
  categoryId: z.coerce.number().positive('Category chuno'),
  limit: z.coerce.number().positive('Limit 0 se zyada honi chahiye'),
});
const empty = { categoryId: '', limit: '' };

export default function Budgets() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [editId, setEditId] = useState(null);
  const client = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } =
    useForm({ resolver: zodResolver(schema), defaultValues: empty });

  const { data: budgets = [] } = useQuery({
    queryKey: ['budgets', month],
    queryFn: () => api(`/api/budgets?month=${month}`),
    enabled: Boolean(month),
  });
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api('/api/categories'),
  });
  const { data: latest = [] } = useQuery({
  queryKey: ['budgets', 'latest'],
  queryFn: () => api('/api/budgets/latest'),
});
  const refresh = () => client.invalidateQueries({ queryKey: ['budgets'] });
  const clear = () => { setEditId(null); reset(empty); };

  const save = useMutation({
    mutationFn: ({ categoryId, limit }) => {
      const limitAmount = Math.round(limit * 100);
      return editId
        ? api(`/api/budgets/${editId}`, 'PUT', { limitAmount })
        : api('/api/budgets', 'POST', { categoryId, limitAmount });
    },
    onSuccess: () => { clear(); refresh(); },
  });
  const remove = useMutation({
    mutationFn: (id) => api(`/api/budgets/${id}`, 'DELETE'),
    onSuccess: () => { clear(); refresh(); },
  });

  return (
    <main>
      <h1>Budgets</h1>
      <input type="month" aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)} />

      <form onSubmit={handleSubmit((values) => save.mutate(values))}>
        {!editId && (
          <select aria-label="Category" {...register('categoryId')}>
            <option value="">Select category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}
        <input type="number" step="0.01" aria-label="Limit" placeholder="Limit (₹)" {...register('limit')} />
        <button disabled={save.isPending}>{editId ? 'Update' : 'Add'}</button>
        {editId && <button type="button" onClick={clear}>Cancel</button>}
        <p>{errors.categoryId?.message || errors.limit?.message || save.error?.message}</p>
      </form>

      {budgets.map((b) => (
        <section key={b.id}>
          <h2>{b.category}</h2>
          <p>
            ₹{b.spent / 100} / ₹{b.limitAmount / 100} ({Math.round((b.spent / b.limitAmount) * 100)}%)
            {b.spent > b.limitAmount && ' ⚠️ Over budget'}
          </p>
          <progress value={b.spent} max={b.limitAmount} />
          <h3>Latest transactions</h3>
<ul>
  {latest
    .filter((t) => t.categoryId === b.categoryId)
    .map((t) => (
      <li key={t.id}>{t.date}: {t.merchant}, ₹{(t.amount / 100).toFixed(2)}</li>
    ))}
</ul>
          <button onClick={() => { setEditId(b.id); reset({ categoryId: b.categoryId, limit: b.limitAmount / 100 }); }}>Edit</button>
          <button onClick={() => window.confirm('Delete budget?') && remove.mutate(b.id)}>Delete</button>
        </section>
      ))}
    </main>
  );
}