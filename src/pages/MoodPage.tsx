import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MOODS, MOOD_MAP, formatShortDate } from '../lib/constants';
import type { MoodId } from '../lib/types';
import { inputCls, PageHeader, PrimaryButton, SecondaryButton } from '../components/ui';

export function MoodPage() {
  const { data, logMood, navigate } = useApp();
  const [selected, setSelected] = useState<MoodId>('calm');
  const [intensity, setIntensity] = useState(4);
  const [note, setNote] = useState('');
  const [reflection, setReflection] = useState('');
  const [range, setRange] = useState<'weekly' | 'monthly'>('weekly');

  const entries = data?.moodEntries || [];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await logMood(selected, note, reflection, intensity);
    setNote('');
    setReflection('');
  };

  const chartData = useMemo(() => {
    const days = range === 'weekly' ? 7 : 14;
    const out: { label: string; score: number; mood: string }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const match = entries.find((e) => e.dateKey === key);
      out.push({
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        score: match ? match.intensity : 0,
        mood: match ? MOOD_MAP[match.mood]?.label : 'No log',
      });
    }
    return out;
  }, [entries, range]);

  const frequencyData = useMemo(() => {
    const counts: Record<string, number> = {};
    entries.forEach((e) => {
      counts[e.mood] = (counts[e.mood] || 0) + 1;
    });
    return MOODS.map((m) => ({ name: m.label, count: counts[m.id] || 0 })).filter((x) => x.count > 0);
  }, [entries]);

  const activeMeta = MOOD_MAP[selected];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Mood"
        subtitle="Track gentle patterns privately — never shared with friends, and paired with non-clinical activity ideas."
        action={
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--vb-muted)]">
            <Lock className="w-3.5 h-3.5 text-[var(--vb-accent)]" />
            <span>Private by default</span>
          </span>
        }
      />

      {/* Check-in Form */}
      <form onSubmit={handleSave} className="vb-card p-6 space-y-5">
        <h2 className="font-display text-lg font-bold">Log today’s mood</h2>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setSelected(m.id);
                setIntensity(m.score);
              }}
              className={`min-h-[62px] rounded-xl flex flex-col items-center justify-center gap-1 border cursor-pointer transition-colors ${
                selected === m.id
                  ? 'border-[var(--vb-accent)] bg-[var(--vb-accent-soft)]'
                  : 'border-transparent bg-[var(--vb-surface-muted)]'
              }`}
            >
              <span className="text-xl">{m.emoji}</span>
              <span className="text-[11px] font-medium">{m.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--vb-muted)] mb-1">
              Optional note
            </label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What shaped your mood today?"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--vb-muted)] mb-1">
              Intensity ({intensity} / 5)
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={intensity}
              onChange={(e) => setIntensity(Number(e.target.value))}
              className="w-full accent-[#9275E8] mt-2"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--vb-muted)] mb-1">
            Short reflection (optional)
          </label>
          <textarea
            rows={2}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="One gentle thing you noticed or want to remember..."
            className={inputCls}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[var(--vb-muted)] max-w-md">
            Idea for {activeMeta.label}: {activeMeta.suggestion}
          </p>
          <div className="flex gap-2">
            <SecondaryButton type="button" onClick={() => navigate('games')}>
              Recommended Games
            </SecondaryButton>
            <PrimaryButton type="submit">Save Check-In</PrimaryButton>
          </div>
        </div>
      </form>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 vb-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Mood Rhythm</h2>
            <div className="inline-flex p-1 rounded-lg bg-[var(--vb-surface-muted)] text-xs">
              {(['weekly', 'monthly'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`px-3 py-1 rounded-md font-medium capitalize cursor-pointer ${
                    range === r ? 'bg-[var(--vb-surface)] text-[var(--vb-accent)]' : 'text-[var(--vb-muted)]'
                  }`}
                >
                  {r === 'weekly' ? '7 Days' : '14 Days'}
                </button>
              ))}
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9275E8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#9275E8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(133,131,151,0.18)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#858397' }} />
                <YAxis domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#858397' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(146,117,232,0.2)',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="score" stroke="#9275E8" strokeWidth={2.5} fill="url(#moodGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 vb-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">Mood Frequency</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={frequencyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(133,131,151,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#858397' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#858397' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#FF8D9E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* History List */}
      <section className="vb-card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Recent Mood History</h2>
        {entries.length === 0 ? (
          <p className="text-sm text-[var(--vb-muted)]">No check-ins yet. Log your first mood above.</p>
        ) : (
          <div className="divide-y divide-[var(--vb-border)]">
            {entries.slice(0, 12).map((e) => {
              const meta = MOOD_MAP[e.mood] || MOOD_MAP.calm;
              return (
                <div key={e.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="text-2xl leading-none mt-0.5">{meta.emoji}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">
                        {meta.label}{' '}
                        <span className="text-xs font-normal text-[var(--vb-muted)] tabular-nums">
                          · {e.intensity}/5
                        </span>
                      </p>
                      {e.note && <p className="text-xs text-[var(--vb-muted)] mt-0.5">{e.note}</p>}
                      {e.reflection && <p className="text-xs italic text-[var(--vb-muted)] mt-0.5">“{e.reflection}”</p>}
                    </div>
                  </div>
                  <span className="text-xs text-[var(--vb-muted)] whitespace-nowrap shrink-0 tabular-nums">
                    {formatShortDate(e.createdAt)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
