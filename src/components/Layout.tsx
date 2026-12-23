import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Compass,
  Gamepad2,
  Home,
  Menu,
  MessageCircleHeart,
  Moon,
  PawPrint,
  Settings,
  SmilePlus,
  Sparkles,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar } from './ui';
import type { PageRoute } from '../lib/types';

interface NavItem {
  label: string;
  route: PageRoute;
  match: PageRoute[];
  icon: React.ComponentType<{ className?: string }>;
}

const DESKTOP_NAV: NavItem[] = [
  { label: 'Home', route: 'dashboard', match: ['dashboard'], icon: Home },
  { label: 'My Diary', route: 'diary', match: ['diary', 'voice-diary', 'diary-calendar'], icon: BookOpen },
  { label: 'VITA AI', route: 'vita-ai', match: ['vita-ai'], icon: Sparkles },
  { label: 'My Circle', route: 'friends', match: ['friends', 'friend-requests', 'find-friends', 'private-chat', 'group-chat'], icon: Users },
  { label: 'Little Moments', route: 'feed', match: ['feed'], icon: MessageCircleHeart },
  { label: 'My Mood', route: 'mood', match: ['mood'], icon: SmilePlus },
  { label: 'Play Zone', route: 'games', match: ['games', 'multiplayer'], icon: Gamepad2 },
  { label: 'My Little World', route: 'pet', match: ['pet', 'garden'], icon: PawPrint },
  { label: 'Memories', route: 'happiness-jar', match: ['happiness-jar', 'time-capsule'], icon: Compass },
  { label: 'Goals', route: 'goals', match: ['goals'], icon: Target },
  { label: 'Settings', route: 'settings', match: ['settings', 'profile'], icon: Settings },
];

const MOBILE_TABS: NavItem[] = [
  { label: 'Home', route: 'dashboard', match: ['dashboard'], icon: Home },
  { label: 'Diary', route: 'diary', match: ['diary', 'voice-diary', 'diary-calendar'], icon: BookOpen },
  { label: 'AI', route: 'vita-ai', match: ['vita-ai'], icon: Sparkles },
  { label: 'Friends', route: 'friends', match: ['friends', 'friend-requests', 'find-friends', 'private-chat', 'group-chat'], icon: Users },
  { label: 'Games', route: 'games', match: ['games', 'multiplayer'], icon: Gamepad2 },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const {
    route,
    navigate,
    profile,
    data,
    isDemo,
    themeMode,
    setThemeMode,
    updateSettings,
  } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);

  const unreadCount = data?.notifications.filter((n) => !n.read).length || 0;
  const pendingReqCount =
    data?.friendRequests.filter((r) => r.status === 'pending' && r.toUid === profile?.uid).length || 0;

  const toggleTheme = () => {
    const next = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(next);
    updateSettings({ themeMode: next }).catch(() => {});
  };

  return (
    <div className="min-h-screen vb-subtle-bg text-[var(--vb-text)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[var(--vb-border)] bg-[var(--vb-surface)]/80 backdrop-blur-md px-4 py-5">
        <button
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-2.5 px-2.5 pb-6 text-left cursor-pointer group"
        >
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#9275E8] to-[#FF8D9E] flex items-center justify-center text-white font-display font-bold text-base shrink-0">
            V
          </span>
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            VITA BELLA
          </span>
        </button>

        <nav className="flex-1 overflow-y-auto space-y-0.5 pr-1" aria-label="Main navigation">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.match.includes(route);
            return (
              <button
                key={item.route}
                onClick={() => navigate(item.route)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--vb-accent-soft)] text-[var(--vb-accent)] font-semibold'
                    : 'text-[var(--vb-muted)] hover:text-[var(--vb-text)] hover:bg-[var(--vb-surface-muted)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.route === 'friends' && pendingReqCount > 0 && (
                  <span className="text-xs font-mono tabular-nums text-[var(--vb-coral)] font-semibold">
                    {pendingReqCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 mt-4 border-t border-[var(--vb-border)] space-y-2.5">
          {isDemo && (
            <div className="px-3 py-2 rounded-xl bg-[#FF8D9E]/12 text-[11px] leading-snug text-[#9C3B4D] dark:text-[#FFB0BC]">
              Local Demo Mode · Saved only in this browser.
            </div>
          )}
          <div className="flex items-center justify-between gap-2 px-1">
            <button
              onClick={() => navigate('profile')}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer hover:opacity-85 transition-opacity"
            >
              <Avatar
                avatarId={profile?.avatarId}
                photoUrl={profile?.photoUrl}
                name={profile?.displayName || 'You'}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{profile?.displayName || 'Guest'}</p>
                <p className="text-xs text-[var(--vb-muted)] truncate">@{profile?.username || 'user'}</p>
              </div>
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl hover:bg-[var(--vb-surface-muted)] text-[var(--vb-muted)] hover:text-[var(--vb-text)] cursor-pointer shrink-0"
              aria-label={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Bar (Mobile + Desktop utility bar) */}
        <header className="sticky top-0 z-30 h-14 vb-glass border-b px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => navigate('dashboard')}
              className="lg:hidden font-display text-base font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
            >
              VITA BELLA
            </button>
            <span className="hidden lg:inline text-sm text-[var(--vb-muted)] whitespace-nowrap">
              {DESKTOP_NAV.find((n) => n.match.includes(route))?.label ||
                (route === 'notifications' ? 'Notifications' : 'Profile')}
            </span>
            {isDemo && (
              <span className="lg:hidden text-[11px] font-medium text-[#9C3B4D] dark:text-[#FFB0BC] whitespace-nowrap">
                · Demo
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={toggleTheme}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--vb-muted)] hover:text-[var(--vb-text)] hover:bg-[var(--vb-surface-muted)] cursor-pointer"
              aria-label="Toggle theme"
            >
              {themeMode === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
            <button
              onClick={() => navigate('notifications')}
              className={`relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                route === 'notifications'
                  ? 'bg-[var(--vb-accent-soft)] text-[var(--vb-accent)]'
                  : 'text-[var(--vb-muted)] hover:text-[var(--vb-text)] hover:bg-[var(--vb-surface-muted)]'
              }`}
              aria-label="Notifications"
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF8D9E] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setMoreOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--vb-muted)] hover:text-[var(--vb-text)] hover:bg-[var(--vb-surface-muted)] cursor-pointer"
              aria-label="Open more menu"
            >
              <Menu className="w-[18px] h-[18px]" />
            </button>
            <button
              onClick={() => navigate('profile')}
              className="hidden sm:flex items-center gap-2 ml-1 rounded-full cursor-pointer hover:opacity-85 transition-opacity"
              aria-label="Open profile"
            >
              <Avatar
                avatarId={profile?.avatarId}
                photoUrl={profile?.photoUrl}
                name={profile?.displayName || 'You'}
                size="sm"
              />
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (compact 58px to stay well under 15% sticky height cap) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 vb-glass border-t pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-[58px] items-center">
          {MOBILE_TABS.map((item) => {
            const Icon = item.icon;
            const active = item.match.includes(route);
            return (
              <button
                key={item.route}
                onClick={() => navigate(item.route)}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-[var(--vb-accent)]' : 'text-[var(--vb-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile More Drawer Sheet */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-sm"
            onClick={() => setMoreOpen(false)}
          />
          <div className="relative bg-[var(--vb-surface)] border-t border-[var(--vb-border)] rounded-t-3xl p-5 max-h-[82vh] overflow-y-auto pb-safe">
            <div className="w-10 h-1 bg-[var(--vb-muted)]/30 rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold">Explore Vita Bella</h2>
              <button
                onClick={() => setMoreOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[var(--vb-surface-muted)] cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ['Little Moments', 'feed'],
                  ['My Mood', 'mood'],
                  ['Voice Diary', 'voice-diary'],
                  ['Diary Calendar', 'diary-calendar'],
                  ['Friend Requests', 'friend-requests'],
                  ['Find Friends', 'find-friends'],
                  ['Private Chat', 'private-chat'],
                  ['Group Chat', 'group-chat'],
                  ['Multiplayer', 'multiplayer'],
                  ['Virtual Pet', 'pet'],
                  ['Garden', 'garden'],
                  ['Happiness Jar', 'happiness-jar'],
                  ['Time Capsule', 'time-capsule'],
                  ['Goals', 'goals'],
                  ['Profile', 'profile'],
                  ['Settings', 'settings'],
                ] as [string, PageRoute][]
              ).map(([label, r]) => (
                <button
                  key={r}
                  onClick={() => {
                    navigate(r);
                    setMoreOpen(false);
                  }}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium text-left transition-colors cursor-pointer ${
                    route === r
                      ? 'bg-[var(--vb-accent-soft)] text-[var(--vb-accent)]'
                      : 'bg-[var(--vb-surface-muted)] text-[var(--vb-text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
