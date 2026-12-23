import React from 'react';
import { ArrowRight, BookLock, Gamepad2, Heart, Moon, PawPrint, Sparkles, Sun, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../lib/constants';
import { PrimaryButton, SafeImage, SecondaryButton } from '../components/ui';

export function LandingPage() {
  const { navigate, enterDemoMode, themeMode, setThemeMode } = useApp();

  const highlights = [
    {
      icon: BookLock,
      title: 'Private Digital & Voice Diary',
      desc: 'Write freely, record voice notes with live transcripts, lock with a PIN, and keep everything strictly invisible to friends.',
    },
    {
      icon: Sparkles,
      title: 'VITA AI Companion',
      desc: 'Switch between Bestie, Comfort, Study, Funny, and Advice modes with transparent opt-in memory controls.',
    },
    {
      icon: Users,
      title: 'My Circle & Little Moments',
      desc: 'Message friends privately, create group chats, and intentionally share joyful moments on a separate feed.',
    },
    {
      icon: Gamepad2,
      title: 'Play Zone & Multiplayer',
      desc: 'Ten playable solo games plus real-time multiplayer rooms for Would You Rather, Drawing Battle, and more.',
    },
    {
      icon: PawPrint,
      title: 'Virtual Pet & Garden',
      desc: 'Care for Luna without stressful penalties and tend a shared friendship garden together.',
    },
    {
      icon: Heart,
      title: 'Happiness Jar & Time Capsule',
      desc: 'Collect small wins in a glowing jar and seal future-self letters until their opening day arrives.',
    },
  ];

  return (
    <div className="min-h-screen vb-subtle-bg text-[var(--vb-text)] flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 vb-glass border-b">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#/landing" className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0">
            VITA BELLA
          </a>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--vb-muted)]">
            <a href="#features" className="hover:text-[var(--vb-text)] transition-colors whitespace-nowrap shrink-0">Features</a>
            <a href="#privacy" className="hover:text-[var(--vb-text)] transition-colors whitespace-nowrap shrink-0">Privacy</a>
            <button onClick={() => navigate('login')} className="hover:text-[var(--vb-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer">Log In</button>
            <button
              onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
              className="hover:text-[var(--vb-text)] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              aria-label="Toggle light or dark mode"
            >
              {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{themeMode === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </nav>
          <div className="flex items-center gap-3 shrink-0">
            <PrimaryButton onClick={() => navigate('signup')} className="text-xs px-4 py-2 min-h-[38px]">
              Get Started
            </PrimaryButton>
          </div>
        </div>
      </header>

      {/* Split Hero */}
      <section className="max-w-7xl mx-auto w-full px-6 pt-12 pb-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <p className="text-xs font-semibold tracking-wider text-[var(--vb-accent)] uppercase">
            Vita Bella
          </p>
          <h1 className="font-display text-[clamp(2.4rem,4.6vw,3.9rem)] font-bold leading-[1.08] tracking-tight text-balance">
            Your life. Your people. Your little universe.
          </h1>
          <p className="text-base sm:text-lg text-[var(--vb-muted)] leading-relaxed max-w-xl">
            A calm, modern home for your private diary, supportive AI companion, closest friendships, daily moods, cozy games, virtual pet, and memories worth keeping.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <PrimaryButton onClick={() => navigate('signup')} className="px-6 py-3 min-h-[48px]">
              <span>Create Free Account</span>
              <ArrowRight className="w-4 h-4" />
            </PrimaryButton>
            <SecondaryButton onClick={enterDemoMode} className="px-6 py-3 min-h-[48px]">
              Explore Demo Mode
            </SecondaryButton>
          </div>
          <p className="text-xs text-[var(--vb-muted)]">
            Google Sign-In &amp; Email accounts backed by Firebase · Optional browser-only Demo Mode
          </p>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[280px] sm:min-h-[380px] rounded-3xl overflow-hidden border border-[var(--vb-border)] shadow-xl shadow-[#9275E8]/10">
            <SafeImage
              src={ASSETS.hero}
              alt="Sunlit lavender journal desk overlooking dawn sky"
              className="w-full h-full object-cover"
              fallbackLabel="VITA BELLA Sanctuary"
            />
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="max-w-7xl mx-auto w-full px-6 py-14 border-t border-[var(--vb-border)]">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
            Everything that makes your day feel connected and calm
          </h2>
          <p className="text-sm sm:text-base text-[var(--vb-muted)] mt-2">
            Designed as distinct, deeply interactive spaces — never a generic feed or cluttered checklist.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {highlights.map((h) => {
            const Icon = h.icon;
            return (
              <div key={h.title} className="vb-card p-6 space-y-3 hover:-translate-y-0.5 transition-transform duration-150">
                <div className="w-10 h-10 rounded-xl bg-[var(--vb-accent-soft)] text-[var(--vb-accent)] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-bold">{h.title}</h3>
                <p className="text-sm text-[var(--vb-muted)] leading-relaxed">{h.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy Commitment */}
      <section id="privacy" className="max-w-7xl mx-auto w-full px-6 py-14 border-t border-[var(--vb-border)]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="rounded-3xl overflow-hidden border border-[var(--vb-border)] aspect-[4/3]">
            <SafeImage
              src={ASSETS.diary}
              alt="Open cream linen diary with pressed violet blossoms and headphones"
              className="w-full h-full object-cover"
              fallbackLabel="Private Diary Sanctuary"
            />
          </div>
          <div className="space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              Private really means private
            </h2>
            <p className="text-sm sm:text-base text-[var(--vb-muted)] leading-relaxed">
              Your diary entries, voice recordings, mood history, Happiness Jar, Time Capsules, and VITA AI chats live behind strict owner-only database rules. Even best friends can never view them, search them, or receive them through the social feed.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <PrimaryButton onClick={() => navigate('login')}>Sign In</PrimaryButton>
              <SecondaryButton onClick={enterDemoMode}>Try Interactive Demo</SecondaryButton>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-[var(--vb-border)] py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--vb-muted)]">
          <span className="font-display font-semibold text-[var(--vb-text)]">VITA BELLA</span>
          <span>Your life. Your people. Your little universe.</span>
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('login')} className="hover:text-[var(--vb-text)] cursor-pointer">Login</button>
            <button onClick={() => navigate('signup')} className="hover:text-[var(--vb-text)] cursor-pointer">Sign Up</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
