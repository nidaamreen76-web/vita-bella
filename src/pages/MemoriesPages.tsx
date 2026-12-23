import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Lock, Mail, MailOpen, Plus, Shuffle, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS, formatShortDate, todayKey } from '../lib/constants';
import type { HappinessNote } from '../lib/types';
import { EmptyState, inputCls, PageHeader, PrimaryButton, SafeImage, SecondaryButton } from '../components/ui';

function MemoryTabs({ active }: { active: 'happiness-jar' | 'time-capsule' }) {
  const { navigate } = useApp();
  return (
    <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--vb-surface-muted)]">
      {(
        [
          ['happiness-jar', 'Happiness Jar'],
          ['time-capsule', 'Time Capsule'],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          onClick={() => navigate(id)}
          className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            active === id ? 'bg-[var(--vb-surface)] text-[var(--vb-accent)] shadow-sm' : 'text-[var(--vb-muted)]'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const NOTE_TONES: Record<HappinessNote['colorTone'], string> = {
  lavender: 'bg-[#9275E8]/14 border-[#9275E8]/30',
  coral: 'bg-[#FF8D9E]/16 border-[#FF8D9E]/30',
  mint: 'bg-[#75C9A5]/16 border-[#75C9A5]/30',
  amber: 'bg-[#F4B47C]/18 border-[#F4B47C]/35',
};

export function HappinessJarPage() {
  const { data, addHappinessNote, deleteHappinessNote } = useApp();
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<HappinessNote['category']>('Gratitude');
  const [tone, setTone] = useState<HappinessNote['colorTone']>('lavender');
  const [picked, setPicked] = useState<HappinessNote | null>(null);

  const notes = data?.happinessNotes || [];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    await addHappinessNote(category, content, tone);
    setContent('');
  };

  const pullRandom = () => {
    if (notes.length === 0) return;
    setPicked(notes[Math.floor(Math.random() * notes.length)]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Happiness Jar"
        subtitle="Drop tiny bright moments inside. Open a random note whenever you need a smile."
        action={
          <PrimaryButton onClick={pullRandom} disabled={notes.length === 0}>
            <Shuffle className="w-4 h-4" />
            <span>Open Random Note</span>
          </PrimaryButton>
        }
      />
      <MemoryTabs active="happiness-jar" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 vb-card p-6 space-y-4">
          <div className="rounded-2xl overflow-hidden border border-[var(--vb-border)] aspect-square max-w-[260px] mx-auto">
            <SafeImage src={ASSETS.jar} alt="Glass happiness jar filled with folded notes" className="w-full h-full object-cover" fallbackLabel="Happiness Jar" />
          </div>
          <p className="text-center text-sm font-medium tabular-nums">
            {notes.length} bright {notes.length === 1 ? 'note' : 'notes'} tucked safely inside
          </p>
          {picked && (
            <motion.div
              key={picked.id}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`p-4 rounded-2xl border ${NOTE_TONES[picked.colorTone]} space-y-1.5`}
            >
              <p className="text-[11px] font-semibold text-[var(--vb-muted)]">{picked.category}</p>
              <p className="text-sm font-medium leading-relaxed">“{picked.content}”</p>
            </motion.div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-5">
          <form onSubmit={handleAdd} className="vb-card p-6 space-y-3">
            <h2 className="font-display text-lg font-bold">Add a happy note</h2>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="A compliment, a cozy moment, or something you are proud of..."
              className={inputCls}
              maxLength={1000}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <select value={category} onChange={(e) => setCategory(e.target.value as HappinessNote['category'])} className={`${inputCls} w-auto py-2 text-xs`}>
                  <option value="Happy Moment">Happy Moment</option>
                  <option value="Compliment">Compliment</option>
                  <option value="Memory">Memory</option>
                  <option value="Achievement">Achievement</option>
                  <option value="Gratitude">Gratitude</option>
                </select>
                <div className="flex items-center gap-1.5">
                  {(['lavender', 'coral', 'mint', 'amber'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTone(t)}
                      className={`w-7 h-7 rounded-full border cursor-pointer ${NOTE_TONES[t]} ${tone === t ? 'ring-2 ring-[var(--vb-accent)]' : ''}`}
                      aria-label={`Color ${t}`}
                    />
                  ))}
                </div>
              </div>
              <PrimaryButton type="submit" disabled={!content.trim()}>Drop in Jar</PrimaryButton>
            </div>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {notes.map((n) => (
              <div key={n.id} className={`p-4 rounded-2xl border ${NOTE_TONES[n.colorTone]} space-y-2`}>
                <div className="flex items-center justify-between text-xs text-[var(--vb-muted)]">
                  <span>{n.category}</span>
                  <button onClick={() => deleteHappinessNote(n.id)} className="hover:text-[#D94F5C] cursor-pointer" aria-label="Delete note">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-sm leading-relaxed">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TimeCapsulePage() {
  const { data, createTimeCapsule, openTimeCapsule, deleteTimeCapsule } = useApp();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [unlockDate, setUnlockDate] = useState(() => {
    const d = new Date(Date.now() + 7 * 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [photoUrl, setPhotoUrl] = useState('');

  const today = todayKey();
  const capsules = data?.timeCapsules || [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    await createTimeCapsule(title, message, unlockDate, photoUrl.trim() || undefined);
    setTitle('');
    setMessage('');
    setPhotoUrl('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Time Capsule"
        subtitle="Seal letters to your future self — they stay locked until the exact date arrives."
      />
      <MemoryTabs active="time-capsule" />

      <form onSubmit={handleCreate} className="vb-card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Write a letter to future you</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Letter title" className={`${inputCls} sm:col-span-2`} />
          <input required type="date" min={today} value={unlockDate} onChange={(e) => setUnlockDate(e.target.value)} className={inputCls} />
        </div>
        <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Dear future me..." className={inputCls} />
        <div className="flex flex-wrap justify-between gap-3 items-center">
          <input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="Optional photo URL" className={`${inputCls} sm:w-72`} />
          <PrimaryButton type="submit">Seal Capsule</PrimaryButton>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {capsules.length === 0 ? (
          <EmptyState title="No capsules yet" description="Write your first note to open next month or next year." />
        ) : (
          capsules.map((c) => {
            const ready = c.unlockDate <= today;
            return (
              <motion.div
                key={c.id}
                whileHover={{ y: -2 }}
                className="vb-card p-6 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${c.isOpened ? 'bg-[#75C9A5]/18 text-[#287D5C]' : 'bg-[var(--vb-accent-soft)] text-[var(--vb-accent)]'}`}>
                      {c.isOpened ? <MailOpen className="w-5 h-5" /> : ready ? <Mail className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-base">{c.title}</h3>
                      <p className="text-xs text-[var(--vb-muted)] tabular-nums">
                        {c.isOpened ? 'Opened' : ready ? 'Ready to open!' : `Sealed until ${c.unlockDate}`}
                      </p>
                    </div>
                  </div>
                  <button onClick={() => deleteTimeCapsule(c.id)} className="p-2 text-[var(--vb-muted)] hover:text-[#D94F5C] cursor-pointer" aria-label="Delete capsule">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {c.isOpened ? (
                  <div className="p-4 rounded-xl bg-[var(--vb-surface-muted)] text-sm leading-relaxed whitespace-pre-wrap">
                    {c.message}
                    <p className="text-[11px] text-[var(--vb-muted)] mt-2">Written {formatShortDate(c.createdAt)}</p>
                  </div>
                ) : ready ? (
                  <PrimaryButton onClick={() => openTimeCapsule(c.id)} className="w-full">
                    Open Sealed Envelope
                  </PrimaryButton>
                ) : (
                  <p className="text-xs text-[var(--vb-muted)] bg-[var(--vb-surface-muted)] p-3 rounded-xl">
                    This envelope stays safely sealed until {c.unlockDate}.
                  </p>
                )}
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function GoalsPage() {
  const { data, saveGoal, deleteGoal } = useApp();
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [deadline, setDeadline] = useState('');
  const [isDailyHabit, setIsDailyHabit] = useState(false);

  const goals = data?.goals || [];
  const completedCount = goals.filter((g) => g.completed).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await saveGoal({ title: title.trim(), description: desc.trim(), deadline, isDailyHabit, progress: 0, completed: false, streak: 0 });
    setTitle('');
    setDesc('');
    setDeadline('');
    setIsDailyHabit(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personal Goals"
        subtitle="Gentle goals and daily habits — celebrate every quiet step forward."
        action={
          <span className="text-xs font-semibold text-[var(--vb-accent)] bg-[var(--vb-accent-soft)] px-3.5 py-2 rounded-xl tabular-nums">
            {completedCount} / {goals.length} completed
          </span>
        }
      />

      <form onSubmit={handleAdd} className="vb-card p-6 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Goal or daily habit title" className={`${inputCls} sm:col-span-2`} />
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={inputCls} />
        </div>
        <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Short note on why this matters to you..." className={inputCls} />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={isDailyHabit} onChange={(e) => setIsDailyHabit(e.target.checked)} className="accent-[#9275E8] w-4 h-4" />
            <span>Make this a daily habit</span>
          </label>
          <PrimaryButton type="submit"><Plus className="w-4 h-4" /><span>Add Goal</span></PrimaryButton>
        </div>
      </form>

      {goals.length === 0 ? (
        <EmptyState title="No goals set yet" description="Start with one gentle habit you would enjoy doing this week." />
      ) : (
        <div className="space-y-3">
          {goals.map((g) => (
            <div key={g.id} className="vb-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    onClick={() =>
                      saveGoal(
                        {
                          title: g.title,
                          completed: !g.completed,
                          progress: !g.completed ? 100 : g.progress,
                          streak: !g.completed ? g.streak + 1 : g.streak,
                        },
                        g.id,
                      )
                    }
                    className={`w-6 h-6 mt-0.5 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      g.completed ? 'bg-[#75C9A5] border-[#75C9A5] text-white' : 'border-[var(--vb-border)]'
                    }`}
                    aria-label="Toggle goal complete"
                  >
                    {g.completed && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <h3 className={`font-display font-bold text-base ${g.completed ? 'line-through opacity-60' : ''}`}>
                      {g.title}
                    </h3>
                    {g.description && <p className="text-xs text-[var(--vb-muted)] mt-0.5">{g.description}</p>}
                    <p className="text-[11px] text-[var(--vb-muted)] mt-1 tabular-nums">
                      {g.isDailyHabit ? `Daily habit · ${g.streak}d streak` : 'Personal goal'}
                      {g.deadline ? ` · Due ${g.deadline}` : ''}
                    </p>
                  </div>
                </div>
                <button onClick={() => deleteGoal(g.id)} className="p-2 text-[var(--vb-muted)] hover:text-[#D94F5C] cursor-pointer" aria-label="Delete goal">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={g.progress}
                  onChange={(e) => saveGoal({ title: g.title, progress: Number(e.target.value), completed: Number(e.target.value) === 100 }, g.id)}
                  className="flex-1 accent-[#9275E8]"
                />
                <span className="text-xs font-mono font-semibold tabular-nums w-10 text-right">{g.progress}%</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
