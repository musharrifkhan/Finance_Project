import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie } from 'recharts';
import { api } from '../api.js';

const colors = ['#277c78', '#f2cdac', '#82c9d7', '#626070', '#c94736'];

export default function Overview() {
  const { data, isPending, isError } = useQuery({
    queryKey: ['overview'],
    queryFn: () => api('/api/overview'),
  });

  if (isPending) return <p>Loading...</p>;
  if (isError) return <p>Something went wrong</p>;

  const pie = data.byCategory.map((c, i) => ({ ...c, fill: colors[i % colors.length] }));

  return (
    <main>
      <h1>Overview</h1>
      <section><h2>Balance</h2><p>₹{data.balance}</p></section>
      <section><h2>Saved in pots</h2><p>₹{data.saved}</p></section>

      <section>
        <h2>Income vs Expense</h2>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data.monthly}>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="income" fill="#277c78" />
            <Bar dataKey="expense" fill="#c94736" />
          </BarChart>
        </ResponsiveContainer>
      </section>

      <section>
        <h2>Spending by category</h2>
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie data={pie} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} label={(e) => e.name} />
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </section>
    </main>
  );
}