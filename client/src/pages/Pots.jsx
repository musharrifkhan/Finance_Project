import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api.js';

const toPaise = (value) => Math.round(Number(value) * 100);

export default function Pots() {
  const client = useQueryClient();
  const [amounts, setAmounts] = useState({});
  const { data, error } = useQuery({ queryKey: ['pots'], queryFn: () => api('/api/pots') });

  const action = useMutation({
    mutationFn: ({ url, method, body }) => api(url, method, body),
    onSuccess: () => client.invalidateQueries({ queryKey: ['pots'] }),
  });

  const create = (e) => {
    e.preventDefault();
    const form = e.target;
    action.mutate(
      { url: '/api/pots', method: 'POST', body: { name: form.potName.value, target: toPaise(form.target.value) } },
      { onSuccess: () => form.reset() },
    );
  };

  const move = (id, sign) =>
    action.mutate({ url: `/api/pots/${id}/money`, method: 'POST', body: { amount: sign * toPaise(amounts[id]) } });

  const edit = (p) => {
    const name = window.prompt('Name', p.name);
    const target = window.prompt('Target (₹)', p.target / 100);
    if (name && target) action.mutate({ url: `/api/pots/${p.id}`, method: 'PUT', body: { name, target: toPaise(target) } });
  };
  if (error) return <main><h1>Saving Pots</h1><p>{error.message}</p></main>;

  if (!data) return <p>Loading...</p>;

  return (
    <main>
      <h1>Saving Pots</h1>
      <p>Balance: ₹{data.balance / 100}</p>
      <form onSubmit={create}>
        <input name="potName" aria-label="Pot name" placeholder="Pot name" required />
        <input name="target" type="number" min="1" step="0.01" aria-label="Target" placeholder="Target (₹)" required />
        <button>Create</button>
      </form>
      <p>{action.error?.message}</p>

      {data.pots.map((p) => (
        <section key={p.id}>
          <h2>{p.name}</h2>
          <p>₹{p.saved / 100} / ₹{p.target / 100} ({Math.round((p.saved / p.target) * 100)}%)</p>
          <progress value={p.saved} max={p.target} />
          <input type="number" min="0.01" step="0.01" aria-label="Amount" value={amounts[p.id] || ''}
            onChange={(e) => setAmounts({ ...amounts, [p.id]: e.target.value })} />
          <button disabled={!(amounts[p.id] > 0) || action.isPending} onClick={() => move(p.id, 1)}>Add</button>
          <button disabled={!(amounts[p.id] > 0) || action.isPending} onClick={() => move(p.id, -1)}>Withdraw</button>
          <button onClick={() => edit(p)}>Edit</button>
          <button onClick={() => window.confirm('Delete pot?') && action.mutate({ url: `/api/pots/${p.id}`, method: 'DELETE' })}>Delete</button>
        </section>
      ))}
    </main>
  );
}