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

// Web Audio se sound, koi audio file nahi chahiye
let audio;
function play(notes, type, gap) {
  audio ??= new AudioContext();
  audio.resume();
  notes.forEach((freq, i) => {
    const start = audio.currentTime + i * gap;
    const osc = audio.createOscillator();
    const volume = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    volume.gain.setValueAtTime(0.15, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + gap * 2);
    osc.connect(volume).connect(audio.destination);
    osc.start(start);
    osc.stop(start + gap * 2);
  });
}

// ek metal "ting": kai be-sur frequencies ek saath, jo jaldi fade hoti hain
function ting(delay, strength) {
  const start = audio.currentTime + delay;
  [2090, 3170, 4710, 6340].forEach((freq, i) => {
    const osc = audio.createOscillator();
    const volume = audio.createGain();
    osc.frequency.value = freq * (0.98 + Math.random() * 0.04);
    volume.gain.setValueAtTime((0.12 * strength) / (i + 1), start);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.25 * strength);
    osc.connect(volume).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.3);
  });
}

// sikka girta hai, uchhalta hai, phir khankhana ke ruk jata hai
function coinDrop() {
  audio ??= new AudioContext();
  audio.resume();
  [0, 0.18, 0.3, 0.38, 0.43, 0.47, 0.5].forEach((t, i) => ting(0.5 + t, 1 - i * 0.12));
}

function Gullak({ mood }) {
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [coins, setCoins] = useState(0);
  const [action, setAction] = useState({ type: null, id: 0 });
  const [reaction, setReaction] = useState(null);

  useEffect(() => {
    if (!action.type) return;
    setReaction(action.type);
    const timer = setTimeout(() => setReaction(null), 1800);
    return () => clearTimeout(timer);
  }, [action]);

  const addCoin = () => {
    setCoins(coins + 1);
    setAction({ type: 'in', id: action.id + 1 });
    coinDrop();
  };
  const takeCoin = () => {
    setCoins(coins - 1);
    setAction({ type: 'out', id: action.id + 1 });
    play([392, 330, 262], 'sawtooth', 0.28); // sad tune
  };
  const face = reaction === 'in' ? 'happy' : reaction === 'out' ? 'worried' : mood;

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
    <div style={{ textAlign: 'center' }}>
    <style>{`.coin.out { animation: rise .9s ease-out forwards; } @keyframes rise { from { transform: translateY(35px); } to { transform: translateY(-80px); opacity: 0; } }`}</style>
    <button ref={ref} className={`gullak ${action.type ? 'fed' : ''}`} aria-label="Drop a coin in the gullak"
      onClick={addCoin}>
      <svg viewBox="0 0 200 200" stroke="#17153b" strokeWidth="4" strokeLinecap="round">
        <g className="pot" key={action.id}>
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
          <path d={moods[face].mouth} fill="none" />
          {reaction === 'out' && <path d="M66 128 q-9 16 0 20 q9 -4 0 -20" fill="#82c9ff" />}
        </g>
        {action.type && <circle key={`c${action.id}`} className={`coin ${action.type}`} cx="100" cy="30" r="13" fill="#ffc53d" />}
      </svg>
    </button>
    <div>
      <button onClick={addCoin}>Add coin</button>
      <button onClick={takeCoin} disabled={coins === 0}>Take coin</button>
    </div>
    <p role="status">Coins: {coins}</p>
    </div>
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