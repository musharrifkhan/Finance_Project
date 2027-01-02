import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { api } from '../api.js';

const colors = ['#ffc53d', '#2ec4a6', '#ff9bb3', '#b8a6ff', '#ff8a5c'];
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
const moods = {
  happy: { line: 'Full tummy, spending under control!', mouth: 'M80 140 Q100 162 120 140' },
  okay: { line: 'Careful, spending thoda badh raha hai.', mouth: 'M82 148 L118 148' },
  worried: { line: 'Alert! Spending bahut high hai.', mouth: 'M80 156 Q100 134 120 156' },
};

function Gullak({ mood }) {
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [coins, setCoins] = useState(0);

  const ref = useRef(null);

  useEffect(() => {
    const follow = (e) => {
      const box = ref.current.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const angle = Math.atan2(dy, dx);
      const reach = Math.min(Math.hypot(dx, dy) / 20, 8);
      setLook({ x: Math.cos(angle) * reach, y: Math.sin(angle) * reach });
    };
    window.addEventListener('pointermove', follow);
    return () => window.removeEventListener('pointermove', follow);
  }, []);

  return (
    <button ref={ref} className={`gullak ${coins ? 'fed' : ''}`} aria-label="Drop a coin in the gullak"
      onClick={() => setCoins(coins + 1)}>
      <svg viewBox="0 0 200 200" stroke="#17153b" strokeWidth="4" strokeLinecap="round">
        <g className="pot" key={coins}>
          <path d="M70 45 Q10 80 22 135 Q35 192 100 190 Q165 192 178 135 Q190 80 130 45 Z" fill="#e4572e" />
          <circle cx="100" cy="36" r="14" fill="#e4572e" />
          <rect x="65" y="42" width="70" height="16" rx="8" fill="#ffc53d" />
          <path d="M84 72 L116 72" strokeWidth="7" />
          {[72, 128].map((x) => (
            <g key={x}>
              <circle cx={x} cy="108" r="17" fill="#fff" />
              <circle cx={x + look.x} cy={108 + look.y} r="7" fill="#17153b" />
            </g>
          ))}
          <path d={moods[mood].mouth} fill="none" />
        </g>
        {coins > 0 && <circle key={`c${coins}`} className="coin" cx="100" cy="30" r="13" fill="#ffc53d" />}
      </svg>
    </button>
  );
}

export default function Overview() {
  const { data, isPending, isError } = useQuery({
    queryKey: ['overview'],
    queryFn: () => api('/api/overview'),
  });

  if (isPending) return <main><h1>Gullak is waking up...</h1></main>;
  if (isError) return <main><h1>Server not responding. Is it running?</h1></main>;

  const latest = data.monthly.at(-1) ?? { income: 0, expense: 0 };
  const ratio = latest.expense / (latest.income || data.balance + latest.expense || 1);
  const mood = ratio < 0.5 ? 'happy' : ratio < 0.85 ? 'okay' : 'worried';
  const biggest = data.byCategory[0]?.value || 1;

  return (
    <main>
      <div className="hero">
        <Gullak mood={mood} />
        <div>
          <h1>{rupees(data.balance)}</h1>
          <p>{moods[mood].line}</p>
        </div>
      </div>

      <div className="stats">
        <section>Saved in pots<strong>{rupees(data.saved)}</strong></section>
        <section>This month’s spending<strong>{rupees(latest.expense)}</strong></section>
      </div>

      <section>
        <h2>Where your money went</h2>
        <div className="bubbles">
          {data.byCategory.map((c, i) => {
            const size = 100 + 100 * Math.sqrt(c.value / biggest);
            return (
              <div key={c.name} className="bubble" style={{ width: size, height: size, background: colors[i % colors.length] }}>
                <b>{c.name}</b>{rupees(c.value)}
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2>Income vs expense</h2>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data.monthly}>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="income" name="Income" fill="#2ec4a6" radius={8} maxBarSize={60} />
            <Bar dataKey="expense" name="Expense" fill="#e4572e" radius={8} maxBarSize={60} />
          </BarChart>
        </ResponsiveContainer>
      </section>
    </main>
  );
}