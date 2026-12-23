import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppLayout } from './components/Layout';
import { ToastHost } from './components/ui';
import { LandingPage } from './pages/LandingPage';
import { ForgotPasswordPage, LoginPage, OnboardingPage, SignupPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { DiaryCalendarPage, DiaryPage, VoiceDiaryPage } from './pages/DiaryPages';
import { VitaAiPage } from './pages/VitaAiPage';
import { FindFriendsPage, FriendRequestsPage, FriendsPage, GroupChatPage, PrivateChatPage } from './pages/CirclePages';
import { FeedPage } from './pages/FeedPage';
import { MoodPage } from './pages/MoodPage';
import { GamesPage, MultiplayerPage } from './pages/GamesPages';
import { GardenPage, PetPage } from './pages/WorldPages';
import { GoalsPage, HappinessJarPage, TimeCapsulePage } from './pages/MemoriesPages';
import { NotificationsPage, ProfilePage, SettingsPage } from './pages/AccountPages';

function RouterOutlet() {
  const { route, authReady, profile, toasts, dismissToast } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen vb-subtle-bg flex flex-col items-center justify-center gap-4">
        <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#9275E8] to-[#FF8D9E] flex items-center justify-center text-white font-display font-bold text-xl animate-pulse">
          V
        </span>
        <p className="text-sm text-[var(--vb-muted)] font-medium">Opening your little universe...</p>
      </div>
    );
  }

  const isPublicRoute = route === 'landing' || route === 'login' || route === 'signup' || route === 'forgot';
  const showAppShell = Boolean(profile) && !isPublicRoute && route !== 'onboarding';

  const renderPage = () => {
    if (!profile && !isPublicRoute) {
      return <LandingPage />;
    }
    switch (route) {
      case 'landing':
        return <LandingPage />;
      case 'login':
        return <LoginPage />;
      case 'signup':
        return <SignupPage />;
      case 'forgot':
        return <ForgotPasswordPage />;
      case 'onboarding':
        return <OnboardingPage />;
      case 'dashboard':
        return <DashboardPage />;
      case 'diary':
        return <DiaryPage />;
      case 'voice-diary':
        return <VoiceDiaryPage />;
      case 'diary-calendar':
        return <DiaryCalendarPage />;
      case 'vita-ai':
        return <VitaAiPage />;
      case 'friends':
        return <FriendsPage />;
      case 'friend-requests':
        return <FriendRequestsPage />;
      case 'find-friends':
        return <FindFriendsPage />;
      case 'private-chat':
        return <PrivateChatPage />;
      case 'group-chat':
        return <GroupChatPage />;
      case 'feed':
        return <FeedPage />;
      case 'mood':
        return <MoodPage />;
      case 'games':
        return <GamesPage />;
      case 'multiplayer':
        return <MultiplayerPage />;
      case 'pet':
        return <PetPage />;
      case 'garden':
        return <GardenPage />;
      case 'happiness-jar':
        return <HappinessJarPage />;
      case 'time-capsule':
        return <TimeCapsulePage />;
      case 'goals':
        return <GoalsPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'profile':
        return <ProfilePage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return profile ? <DashboardPage /> : <LandingPage />;
    }
  };

  const animatedContent = (
    <AnimatePresence mode="wait">
      <motion.div
        key={showAppShell ? route : `pub-${route}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      >
        {renderPage()}
      </motion.div>
    </AnimatePresence>
  );

  return (
    <>
      {showAppShell ? <AppLayout>{animatedContent}</AppLayout> : animatedContent}
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <RouterOutlet />
      </AppProvider>
    </ErrorBoundary>
  );
}
