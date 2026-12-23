import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Gamepad2,
  Mic,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ASSETS,
  DAILY_AFFIRMATIONS,
  DAILY_QUESTIONS,
  MOODS,
  MOOD_MAP,
  formatRelativeTime,
  todayKey,
} from '../lib/constants';
import type { MoodId } from '../lib/types';
import { Avatar, PrimaryButton, SafeImage, SecondaryButton } from '../components/ui';

export function DashboardPage() {
  const { profile, data, navigate, logMood, toast } = useApp();
  const [affirmationIdx, setAffirmationIdx] = useState(() => new Date().getDate() % DAILY_AFFIRMATIONS.length);
  const [customAffirmation, setCustomAffirmation] = useState('');
  const [customQuestion, setCustomQuestion] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const latestMood = data?.moodEntries[0];
  const todayMood = data?.moodEntries.find((m) => m.dateKey === todayKey())?.mood;
  const activeMoodId: MoodId = todayMood || latestMood?.mood || 'calm';
  const moodInfo = MOOD_MAP[activeMoodId] || MOOD_MAP.calm;

  const affirmation = customAffirmation || DAILY_AFFIRMATIONS[affirmationIdx];
  const question = customQuestion || DAILY_QUESTIONS[affirmationIdx % DAILY_QUESTIONS.length];

  const handleRefreshSpark = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/vita-ai/daily-spark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood: activeMoodId, userName: profile?.displayName }),
      });
      if (res.ok) {
        const json = await res.json();
        setCustomAffirmation(json.affirmation);
        setCustomQuestion(json.question);
        toast('Refreshed your daily spark!', 'success');
      } else {
        setAffirmationIdx((i) => (i + 1) % DAILY_AFFIRMATIONS.length);
      }
    } catch {
      setAffirmationIdx((i) => (i + 1) % DAILY_AFFIRMATIONS.length);
    } finally {
      setRefreshing(false);
    }
  };

  const quickMood = async (id: MoodId) => {
    await logMood(id, 'Quick dashboard check-in', '', MOOD_MAP[id].score);
  };

  const activeGoalsCount = data?.goals.filter((g) => !g.completed).length || 0;
  const diaryCount = data?.diaryEntries.length || 0;
  const friendsCount = data?.friendships.length || 0;
  const jarCount = data?.happinessNotes.length || 0;

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <section className="vb-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <Avatar
            avatarId={profile?.avatarId}
            photoUrl={profile?.photoUrl}
            name={profile?.displayName || 'You'}
            size="lg"
          />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--vb-muted)]">{today}</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5 truncate">
              Hey, welcome back!
            </h1>
            <p className="text-sm text-[var(--vb-muted)] mt-1 max-w-xl leading-relaxed">
              {affirmation}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <PrimaryButton onClick={() => navigate('diary')}>
            <BookOpen className="w-4 h-4" />
            <span>Write Diary</span>
          </PrimaryButton>
          <SecondaryButton onClick={() => navigate('voice-diary')}>
            <Mic className="w-4 h-4" />
            <span>Voice Note</span>
          </SecondaryButton>
          <button
            onClick={handleRefreshSpark}
            disabled={refreshing}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[var(--vb-surface-muted)] hover:bg-[var(--vb-accent-soft)] text-[var(--vb-muted)] hover:text-[var(--vb-accent)] cursor-pointer disabled:opacity-50"
            aria-label="Refresh daily message"
            title="Refresh daily message"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </section>

      {/* Quiet Summary Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Private Diary', value: diaryCount, sub: 'entries saved', to: 'diary' as const },
          { label: 'My Circle', value: friendsCount, sub: 'friends connected', to: 'friends' as const },
          { label: 'Happiness Jar', value: jarCount, sub: 'bright notes', to: 'happiness-jar' as const },
          { label: 'Active Goals', value: activeGoalsCount, sub: 'in progress', to: 'goals' as const },
        ].map((stat) => (
          <button
            key={stat.label}
            onClick={() => navigate(stat.to)}
            className="vb-card p-4 text-left hover:border-[var(--vb-accent)]/40 transition-colors cursor-pointer"
          >
            <p className="text-xs text-[var(--vb-muted)]">{stat.label}</p>
            <p className="font-display text-2xl font-bold tabular-nums mt-1">{stat.value}</p>
            <p className="text-xs text-[var(--vb-muted)] mt-0.5">{stat.sub}</p>
          </button>
        ))}
      </div>

      {/* Mood Selector */}
      <section className="vb-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">How are you feeling right now?</h2>
            <p className="text-xs text-[var(--vb-muted)] mt-0.5">
              Private mood check-in — only you can ever see your history.
            </p>
          </div>
          <button
            onClick={() => navigate('mood')}
            className="text-xs font-semibold text-[var(--vb-accent)] hover:underline whitespace-nowrap cursor-pointer"
          >
            View charts
          </button>
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {MOODS.map((m) => {
            const active = todayMood === m.id;
            return (
              <button
                key={m.id}
                onClick={() => quickMood(m.id)}
                className={`min-h-[60px] flex flex-col items-center justify-center gap-1 rounded-xl border text-center transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--vb-accent)] bg-[var(--vb-accent-soft)]'
                    : 'border-transparent bg-[var(--vb-surface-muted)] hover:border-[var(--vb-border)]'
                }`}
              >
                <span className="text-xl leading-none" aria-hidden="true">{m.emoji}</span>
                <span className="text-[11px] font-medium truncate w-full px-1">{m.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bento Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left column */}
        <div className="lg:col-span-7 space-y-5">
          {/* VITA AI Shortcut */}
          <div className="vb-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--vb-accent)]">
                <Sparkles className="w-4 h-4" />
                <span>VITA AI · AI Companion</span>
              </div>
              <h2 className="font-display text-lg font-bold">Need a warm chat, joke, or study buddy?</h2>
              <p className="text-sm text-[var(--vb-muted)]">
                {moodInfo.suggestion}
              </p>
            </div>
            <PrimaryButton onClick={() => navigate('vita-ai')}>
              Chat Now
            </PrimaryButton>
          </div>

          {/* Daily Question */}
          <div className="vb-card p-6 space-y-3">
            <p className="text-xs font-medium text-[var(--vb-muted)]">Daily question</p>
            <p className="font-display text-xl font-semibold leading-snug text-balance">
              “{question}”
            </p>
            <div className="pt-1 flex items-center gap-3">
              <SecondaryButton onClick={() => navigate('diary')}>
                Answer in Private Diary
              </SecondaryButton>
            </div>
          </div>

          {/* Recent Memories */}
          <div className="vb-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Recent private entries</h2>
              <button
                onClick={() => navigate('diary')}
                className="text-xs font-semibold text-[var(--vb-accent)] hover:underline cursor-pointer"
              >
                Open diary
              </button>
            </div>
            {data && data.diaryEntries.length > 0 ? (
              <div className="divide-y divide-[var(--vb-border)]">
                {data.diaryEntries.slice(0, 3).map((entry) => (
                  <button
                    key={entry.id}
                    onClick={() => navigate('diary')}
                    className="w-full py-3 flex items-start justify-between gap-4 text-left hover:opacity-80 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">
                        {entry.title || 'Untitled entry'}
                      </p>
                      <p className="text-xs text-[var(--vb-muted)] line-clamp-1 mt-0.5">
                        {entry.content}
                      </p>
                    </div>
                    <span className="text-xs text-[var(--vb-muted)] whitespace-nowrap shrink-0 tabular-nums">
                      {MOOD_MAP[entry.mood]?.emoji} · {entry.dateKey}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--vb-muted)]">Your diary is ready for its very first thought.</p>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="lg:col-span-5 space-y-5">
          {/* Virtual Pet Widget */}
          <div className="vb-card overflow-hidden">
            <div className="grid grid-cols-5 items-stretch">
              <div className="col-span-2 aspect-square">
                <SafeImage
                  src={ASSETS.pet}
                  alt={data?.pet.name || 'Luna'}
                  className="w-full h-full object-cover"
                  fallbackLabel="Luna"
                />
              </div>
              <div className="col-span-3 p-4 flex flex-col justify-between gap-2">
                <div>
                  <p className="text-xs text-[var(--vb-muted)]">Virtual Pet · Level {data?.pet.level || 1}</p>
                  <h3 className="font-display text-lg font-bold mt-0.5">{data?.pet.name || 'Luna'}</h3>
                  <p className="text-xs text-[var(--vb-muted)] mt-1 tabular-nums">
                    Happiness {data?.pet.happiness ?? 85}% · XP {data?.pet.xp ?? 0}
                  </p>
                </div>
                <SecondaryButton onClick={() => navigate('pet')} className="self-start text-xs px-3.5 min-h-[36px]">
                  <span>Visit Pet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </SecondaryButton>
              </div>
            </div>
          </div>

          {/* Recommended Game */}
          <div className="vb-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--vb-muted)] flex items-center gap-1.5">
                <Gamepad2 className="w-4 h-4 text-[var(--vb-accent)]" />
                <span>Recommended for {moodInfo.label}</span>
              </span>
            </div>
            <h3 className="font-display text-base font-bold">
              {moodInfo.recommendedGames.join(' · ')}
            </h3>
            <div className="flex items-center gap-2">
              <SecondaryButton onClick={() => navigate('games')} className="text-xs min-h-[38px]">
                Play Solo
              </SecondaryButton>
              <SecondaryButton onClick={() => navigate('multiplayer')} className="text-xs min-h-[38px]">
                Play With Friends
              </SecondaryButton>
            </div>
          </div>

          {/* Happiness Jar Shortcut */}
          <button
            onClick={() => navigate('happiness-jar')}
            className="vb-card w-full p-4 flex items-center gap-4 text-left hover:border-[var(--vb-accent)]/40 transition-colors cursor-pointer"
          >
            <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-[var(--vb-border)]">
              <SafeImage src={ASSETS.jar} alt="Happiness Jar" className="w-full h-full object-cover" fallbackLabel="Jar" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-base font-bold">Happiness Jar</h3>
              <p className="text-xs text-[var(--vb-muted)] mt-0.5">
                Pull a random note when you want a quick smile ({jarCount} saved).
              </p>
            </div>
          </button>

          {/* Friends Activity */}
          <div className="vb-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--vb-muted)] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[var(--vb-accent)]" />
                <span>Little Moments</span>
              </span>
              <button
                onClick={() => navigate('feed')}
                className="text-xs font-semibold text-[var(--vb-accent)] hover:underline cursor-pointer"
              >
                Open feed
              </button>
            </div>
            {data && data.posts.length > 0 ? (
              <div className="space-y-3">
                {data.posts.slice(0, 2).map((p) => (
                  <div key={p.id} className="flex items-start gap-2.5 text-sm">
                    <Avatar avatarId={p.authorAvatar} name={p.authorName} size="xs" />
                    <div className="min-w-0">
                      <p className="text-xs">
                        <span className="font-semibold">{p.authorName}</span>{' '}
                        <span className="text-[var(--vb-muted)]">· {formatRelativeTime(p.createdAt)}</span>
                      </p>
                      <p className="text-xs text-[var(--vb-muted)] line-clamp-2 mt-0.5">{p.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--vb-muted)]">No shared posts yet. Visit Little Moments to say hi.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
