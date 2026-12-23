import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
import { hashPin, todayKey } from '../lib/constants';
import { realtime } from '../lib/realtime';
import {
  createDemoProfile,
  createDemoSnapshot,
  makeDefaultGarden,
  makeDefaultPet,
  makeDefaultSettings,
  type AppDataSnapshot,
} from '../lib/demoSeed';
import type {
  AccentTheme,
  AiMemory,
  AiMessage,
  AiMode,
  AppNotification,
  BlockedUser,
  ChatMessage,
  Conversation,
  DiaryEntry,
  FontScale,
  FriendRequest,
  Friendship,
  Garden,
  GardenPlant,
  HappinessNote,
  MoodEntry,
  MoodId,
  PageRoute,
  PersonalGoal,
  PrivateSettings,
  SocialPost,
  TimeCapsule,
  ToastItem,
  UserProfile,
  VirtualPet,
} from '../lib/types';

const DEMO_STORAGE_KEY = 'vita_bella_demo_v1';
const THEME_STORAGE_KEY = 'vita_bella_theme_v1';
const ACCENT_STORAGE_KEY = 'vita_bella_accent_v1';
const FONT_STORAGE_KEY = 'vita_bella_font_v1';

const VALID_ROUTES = new Set<PageRoute>([
  'landing', 'login', 'signup', 'forgot', 'onboarding', 'dashboard',
  'diary', 'voice-diary', 'diary-calendar', 'vita-ai',
  'friends', 'friend-requests', 'find-friends', 'private-chat', 'group-chat',
  'feed', 'mood', 'games', 'multiplayer', 'pet', 'garden',
  'happiness-jar', 'time-capsule', 'goals', 'notifications', 'profile', 'settings',
]);

function readRouteFromHash(): PageRoute {
  const h = window.location.hash.replace(/^#\/?/, '').split('?')[0] as PageRoute;
  return VALID_ROUTES.has(h) ? h : 'landing';
}

function makeId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

interface AppContextValue {
  route: PageRoute;
  navigate: (to: PageRoute) => void;
  authReady: boolean;
  isDemo: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  settings: PrivateSettings | null;
  data: AppDataSnapshot | null;
  blockedUsers: BlockedUser[];
  diaryUnlocked: boolean;
  onlineUserIds: string[];
  activeConvId: string | null;
  setActiveConvId: (id: string | null) => void;
  toasts: ToastItem[];
  toast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  dismissToast: (id: string) => void;

  // Theme
  themeMode: 'light' | 'dark';
  accent: AccentTheme;
  fontScale: FontScale;
  setThemeMode: (m: 'light' | 'dark') => void;
  setAccent: (a: AccentTheme) => void;
  setFontScale: (s: FontScale) => void;

  // Auth
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signupWithEmail: (email: string, password: string, displayName: string, username: string) => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  enterDemoMode: () => void;
  logout: () => Promise<void>;

  // Profile & Settings
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  updateSettings: (patch: Partial<PrivateSettings>) => Promise<void>;
  unlockDiary: (pin: string) => Promise<boolean>;
  lockDiary: () => void;
  setDiaryPin: (pin: string | null) => Promise<void>;

  // Diary
  saveDiaryEntry: (entry: Omit<DiaryEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteDiaryEntry: (id: string) => Promise<void>;

  // Mood
  logMood: (mood: MoodId, note: string, reflection: string, intensity: number) => Promise<void>;

  // Happiness Jar
  addHappinessNote: (category: HappinessNote['category'], content: string, colorTone: HappinessNote['colorTone']) => Promise<void>;
  deleteHappinessNote: (id: string) => Promise<void>;

  // Time Capsule
  createTimeCapsule: (title: string, message: string, unlockDate: string, photoUrl?: string) => Promise<void>;
  openTimeCapsule: (id: string) => Promise<boolean>;
  deleteTimeCapsule: (id: string) => Promise<void>;

  // Goals
  saveGoal: (goal: Partial<PersonalGoal> & { title: string }, existingId?: string) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;

  // VITA AI
  sendAiMessage: (text: string, mode: AiMode) => Promise<{ ok: boolean; reply?: string; error?: string }>;
  clearAiHistory: () => Promise<void>;
  addAiMemory: (fact: string) => Promise<void>;
  deleteAiMemory: (id: string) => Promise<void>;

  // Virtual Pet & Garden
  updatePet: (patch: Partial<VirtualPet>) => Promise<void>;
  plantFlower: (plantType: GardenPlant['plantType']) => Promise<void>;
  waterGardenPlant: (plantId: string) => Promise<void>;
  toggleGardenShared: () => Promise<void>;

  // Social & Friends
  searchUsers: (q: string) => Promise<UserProfile[]>;
  sendFriendRequest: (target: { uid: string; displayName: string; username: string }) => Promise<void>;
  respondFriendRequest: (reqId: string, action: 'accepted' | 'rejected') => Promise<void>;
  removeFriendship: (friendshipId: string) => Promise<void>;
  blockUser: (targetUid: string, targetUsername: string) => Promise<void>;
  unblockUser: (blockId: string) => Promise<void>;
  reportItem: (targetType: 'user' | 'post' | 'message', targetId: string, reason: string, details?: string) => Promise<void>;

  // Messaging
  ensureDmConversation: (friendUid: string, friendName: string) => Promise<string>;
  createGroupConversation: (title: string, memberIds: string[]) => Promise<string>;
  sendChatMessage: (convId: string, text: string, kind?: ChatMessage['kind'], mediaUrl?: string, durationSec?: number) => Promise<void>;
  deleteChatMessage: (convId: string, msgId: string) => Promise<void>;

  // Little Moments Feed
  createPost: (content: string, category: SocialPost['category'], visibility: SocialPost['visibility'], photoUrl?: string) => Promise<void>;
  toggleLikePost: (postId: string, reaction?: string) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  addPostComment: (postId: string, text: string) => Promise<void>;
  loadPostComments: (postId: string) => Promise<{ id: string; authorId: string; authorName: string; text: string; createdAt: string }[]>;

  // Notifications
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  exportAllData: () => void;
  deleteAllDiaryData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<PageRoute>(() => readRouteFromHash());
  const [authReady, setAuthReady] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<PrivateSettings | null>(null);
  const [data, setData] = useState<AppDataSnapshot | null>(null);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [diaryUnlocked, setDiaryUnlocked] = useState(true);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [themeMode, setThemeModeState] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [accent, setAccentState] = useState<AccentTheme>(() => {
    const saved = localStorage.getItem(ACCENT_STORAGE_KEY) as AccentTheme | null;
    return saved === 'coral' || saved === 'mint' ? saved : 'violet';
  });
  const [fontScale, setFontScaleState] = useState<FontScale>(() => {
    const saved = localStorage.getItem(FONT_STORAGE_KEY) as FontScale | null;
    return saved === 'sm' || saved === 'lg' ? saved : 'md';
  });

  const toast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = makeId('t');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const navigate = useCallback((to: PageRoute) => {
    if (window.location.hash !== `#/${to}`) {
      window.location.hash = `#/${to}`;
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(readRouteFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Apply theme, accent, and font scale cleanly on <html>
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle('dark', themeMode === 'dark');
    el.setAttribute('data-accent', accent);
    el.setAttribute('data-font-scale', fontScale);
    localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    localStorage.setItem(ACCENT_STORAGE_KEY, accent);
    localStorage.setItem(FONT_STORAGE_KEY, fontScale);
  }, [themeMode, accent, fontScale]);

  const setThemeMode = useCallback((m: 'light' | 'dark') => setThemeModeState(m), []);
  const setAccent = useCallback((a: AccentTheme) => setAccentState(a), []);
  const setFontScale = useCallback((s: FontScale) => setFontScaleState(s), []);

  // Persist demo snapshot whenever it changes
  const persistDemo = useCallback((nextProfile: UserProfile, nextSettings: PrivateSettings, nextData: AppDataSnapshot) => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({ profile: nextProfile, settings: nextSettings, data: nextData }));
    } catch {
      // ignore quota errors
    }
  }, []);

  // Startup Firestore check
  useEffect(() => {
    testConnection();
  }, []);

  // Realtime WebSocket subscription for online presence
  useEffect(() => {
    return realtime.subscribe((msg) => {
      if (msg.type === 'presence:update' && Array.isArray(msg.users)) {
        setOnlineUserIds((msg.users as { userId: string }[]).map((u) => u.userId));
      }
      if (msg.type === 'chat:message' && typeof msg.convId === 'string' && msg.message) {
        const incoming = msg.message as ChatMessage;
        setData((prev) => {
          if (!prev) return prev;
          const existing = prev.messagesByConv[msg.convId as string] || [];
          if (existing.some((m) => m.id === incoming.id)) return prev;
          return {
            ...prev,
            messagesByConv: {
              ...prev.messagesByConv,
              [msg.convId as string]: [...existing, incoming],
            },
          };
        });
      }
    });
  }, []);

  useEffect(() => {
    if (profile) {
      realtime.identify(profile.uid, profile.displayName);
    }
  }, [profile]);

  const loadFirebaseUserData = useCallback(async (u: User) => {
    const uid = u.uid;
    const profileRef = doc(db, 'users', uid);
    let userProfile: UserProfile | null = null;
    try {
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        const d = snap.data();
        userProfile = {
          uid,
          username: d.username || 'user',
          usernameLower: d.usernameLower || 'user',
          displayName: d.displayName || u.displayName || 'Friend',
          bio: d.bio || '',
          avatarId: d.avatarId || 'lavender',
          photoUrl: d.photoUrl || u.photoURL || '',
          themeAccent: (d.themeAccent as AccentTheme) || 'violet',
          showOnlineStatus: d.showOnlineStatus !== false,
          isPrivateProfile: Boolean(d.isPrivateProfile),
          allowFriendRequests: d.allowFriendRequests !== false,
          moodVisibility: 'private',
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      } else {
        const baseUsername = (u.email?.split('@')[0] || u.displayName || 'friend').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 18) || 'friend';
        const uname = `${baseUsername}${uid.slice(0, 3).toLowerCase()}`;
        await setDoc(profileRef, {
          uid,
          username: uname,
          usernameLower: uname.toLowerCase(),
          displayName: u.displayName || baseUsername,
          bio: '',
          avatarId: 'lavender',
          photoUrl: u.photoURL || '',
          themeAccent: 'violet',
          showOnlineStatus: true,
          isPrivateProfile: false,
          allowFriendRequests: true,
          moodVisibility: 'private',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        userProfile = {
          uid,
          username: uname,
          usernameLower: uname.toLowerCase(),
          displayName: u.displayName || baseUsername,
          bio: '',
          avatarId: 'lavender',
          photoUrl: u.photoURL || '',
          themeAccent: 'violet',
          showOnlineStatus: true,
          isPrivateProfile: false,
          allowFriendRequests: true,
          moodVisibility: 'private',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }

    // Load private settings
    let priv: PrivateSettings = makeDefaultSettings(uid, u.email || '');
    try {
      const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'settings'));
      if (privSnap.exists()) {
        const d = privSnap.data();
        priv = {
          ...priv,
          ...d,
          uid,
          updatedAt: tsToIso(d.updatedAt),
        };
      } else {
        await setDoc(doc(db, 'users', uid, 'private', 'settings'), {
          uid,
          email: u.email || '',
          pinEnabled: false,
          pinHash: '',
          aiMemoryEnabled: false,
          notifyFriendRequests: true,
          notifyMessages: true,
          notifyGames: true,
          notifySocial: true,
          themeMode,
          fontScale,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Keep default settings if unreadable
    }

    setProfile(userProfile);
    setSettings(priv);
    setDiaryUnlocked(!priv.pinEnabled);
    if (priv.themeMode === 'dark' || priv.themeMode === 'light') setThemeModeState(priv.themeMode);
    if (userProfile?.themeAccent) setAccentState(userProfile.themeAccent);

    // Load all owner-scoped private collections in parallel (bounded by limit)
    const safeList = async <T,>(colPath: string, mapper: (id: string, d: Record<string, unknown>) => T): Promise<T[]> => {
      try {
        const snap = await getDocs(query(collection(db, colPath), limit(50)));
        return snap.docs.map((docItem) => mapper(docItem.id, docItem.data() as Record<string, unknown>));
      } catch (err) {
        console.warn(`Could not load ${colPath}:`, err);
        return [];
      }
    };

    const [
      diaryEntries,
      moodEntries,
      happinessNotes,
      timeCapsules,
      goals,
      aiMessages,
      aiMemories,
      gardenPlants,
      posts,
    ] = await Promise.all([
      safeList<DiaryEntry>(`users/${uid}/diaryEntries`, (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        title: String(d.title || ''),
        content: String(d.content || ''),
        mood: (d.mood as MoodId) || 'calm',
        dateKey: String(d.dateKey || todayKey()),
        isDraft: Boolean(d.isDraft),
        isFavorite: Boolean(d.isFavorite),
        stickers: Array.isArray(d.stickers) ? (d.stickers as string[]) : [],
        photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : undefined,
        audioTranscript: typeof d.audioTranscript === 'string' ? d.audioTranscript : undefined,
        audioDurationSec: typeof d.audioDurationSec === 'number' ? d.audioDurationSec : undefined,
        hasAudio: Boolean(d.hasAudio),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      })),
      safeList<MoodEntry>(`users/${uid}/moodEntries`, (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        mood: (d.mood as MoodId) || 'calm',
        note: String(d.note || ''),
        reflection: String(d.reflection || ''),
        intensity: Number(d.intensity || 3),
        dateKey: String(d.dateKey || todayKey()),
        createdAt: tsToIso(d.createdAt),
      })),
      safeList<HappinessNote>(`users/${uid}/happinessNotes`, (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        category: (d.category as HappinessNote['category']) || 'Gratitude',
        content: String(d.content || ''),
        colorTone: (d.colorTone as HappinessNote['colorTone']) || 'lavender',
        createdAt: tsToIso(d.createdAt),
      })),
      safeList<TimeCapsule>(`users/${uid}/timeCapsules`, (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        title: String(d.title || ''),
        message: String(d.message || ''),
        unlockDate: String(d.unlockDate || todayKey()),
        isOpened: Boolean(d.isOpened),
        photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : undefined,
        createdAt: tsToIso(d.createdAt),
      })),
      safeList<PersonalGoal>(`users/${uid}/goals`, (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        title: String(d.title || ''),
        description: String(d.description || ''),
        deadline: String(d.deadline || ''),
        progress: Number(d.progress || 0),
        completed: Boolean(d.completed),
        isDailyHabit: Boolean(d.isDailyHabit),
        streak: Number(d.streak || 0),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      })),
      safeList<AiMessage>(`users/${uid}/aiConversations`, (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        role: d.role === 'user' ? 'user' : 'assistant',
        mode: (d.mode as AiMode) || 'bestie',
        text: String(d.text || ''),
        createdAt: tsToIso(d.createdAt),
      })),
      safeList<AiMemory>(`users/${uid}/aiMemories`, (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        fact: String(d.fact || ''),
        createdAt: tsToIso(d.createdAt),
      })),
      safeList<GardenPlant>(`gardens/${uid}/plants`, (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        plantedBy: String(d.plantedBy || uid),
        plantedByName: String(d.plantedByName || userProfile?.displayName || 'You'),
        plantType: (d.plantType as GardenPlant['plantType']) || 'lavender',
        wateredCount: Number(d.wateredCount || 0),
        stage: Number(d.stage || 1),
        createdAt: tsToIso(d.createdAt),
      })),
      (async (): Promise<SocialPost[]> => {
        try {
          const snap = await getDocs(query(collection(db, 'posts'), where('visibility', '==', 'public'), limit(30)));
          return snap.docs.map((item) => {
            const d = item.data();
            return {
              id: item.id,
              authorId: String(d.authorId),
              authorName: String(d.authorName || 'Member'),
              authorUsername: String(d.authorUsername || ''),
              authorAvatar: String(d.authorAvatar || 'lavender'),
              content: String(d.content || ''),
              category: (d.category as SocialPost['category']) || 'moment',
              photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : undefined,
              visibility: (d.visibility as SocialPost['visibility']) || 'public',
              likeCount: Number(d.likeCount || 0),
              commentCount: Number(d.commentCount || 0),
              createdAt: tsToIso(d.createdAt),
              updatedAt: tsToIso(d.updatedAt),
            };
          });
        } catch {
          return [];
        }
      })(),
    ]);

    // Pet & Garden root docs
    let pet = makeDefaultPet(uid);
    try {
      const petSnap = await getDoc(doc(db, 'users', uid, 'pet', 'main'));
      if (petSnap.exists()) {
        const d = petSnap.data();
        pet = { ...pet, ...d, id: 'main', ownerId: uid, updatedAt: tsToIso(d.updatedAt) };
      } else {
        await setDoc(doc(db, 'users', uid, 'pet', 'main'), {
          ownerId: uid,
          name: pet.name,
          species: pet.species,
          level: pet.level,
          xp: pet.xp,
          happiness: pet.happiness,
          energy: pet.energy,
          hunger: pet.hunger,
          accessory: pet.accessory,
          unlockedSpecies: pet.unlockedSpecies,
          unlockedAccessories: pet.unlockedAccessories,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // fallback default pet in memory
    }

    let garden = makeDefaultGarden(uid, userProfile.displayName);
    try {
      const gSnap = await getDoc(doc(db, 'gardens', uid));
      if (gSnap.exists()) {
        const d = gSnap.data();
        garden = { ...garden, ...d, ownerId: uid, updatedAt: tsToIso(d.updatedAt) };
      } else {
        await setDoc(doc(db, 'gardens', uid), {
          ownerId: uid,
          ownerName: userProfile.displayName,
          isShared: true,
          theme: 'terrace',
          waterCount: 0,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // ignore
    }

    // Scoped friend requests, friendships, conversations, notifications, blockedUsers
    let friendRequests: FriendRequest[] = [];
    let friendships: Friendship[] = [];
    let conversations: Conversation[] = [];
    let notifications: AppNotification[] = [];
    let blocks: BlockedUser[] = [];
    try {
      const [inSnap, outSnap, fsSnap, convSnap, notifSnap, blkSnap] = await Promise.all([
        getDocs(query(collection(db, 'friendRequests'), where('toUid', '==', uid), limit(30))),
        getDocs(query(collection(db, 'friendRequests'), where('fromUid', '==', uid), limit(30))),
        getDocs(query(collection(db, 'friendships'), where('users', 'array-contains', uid), limit(50))),
        getDocs(query(collection(db, 'conversations'), where('participantIds', 'array-contains', uid), limit(30))),
        getDocs(query(collection(db, 'notifications'), where('recipientId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'blockedUsers'), where('ownerId', '==', uid), limit(30))),
      ]);
      const seenReq = new Set<string>();
      for (const docItem of [...inSnap.docs, ...outSnap.docs]) {
        if (seenReq.has(docItem.id)) continue;
        seenReq.add(docItem.id);
        const d = docItem.data();
        friendRequests.push({
          id: docItem.id,
          fromUid: String(d.fromUid),
          toUid: String(d.toUid),
          fromName: String(d.fromName || ''),
          fromUsername: String(d.fromUsername || ''),
          toName: String(d.toName || ''),
          toUsername: String(d.toUsername || ''),
          status: (d.status as FriendRequest['status']) || 'pending',
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        });
      }
      friendships = fsSnap.docs.map((item) => {
        const d = item.data();
        return {
          id: item.id,
          userA: String(d.userA),
          userB: String(d.userB),
          users: Array.isArray(d.users) ? (d.users as string[]) : [],
          createdAt: tsToIso(d.createdAt),
        };
      });
      conversations = convSnap.docs.map((item) => {
        const d = item.data();
        return {
          id: item.id,
          type: d.type === 'group' ? 'group' : 'dm',
          title: String(d.title || 'Chat'),
          createdBy: String(d.createdBy),
          participantIds: Array.isArray(d.participantIds) ? (d.participantIds as string[]) : [],
          lastMessageText: String(d.lastMessageText || ''),
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      notifications = notifSnap.docs.map((item) => {
        const d = item.data();
        return {
          id: item.id,
          recipientId: String(d.recipientId),
          actorName: String(d.actorName || ''),
          type: (d.type as AppNotification['type']) || 'system',
          title: String(d.title || ''),
          body: String(d.body || ''),
          read: Boolean(d.read),
          linkPath: (d.linkPath as PageRoute) || 'dashboard',
          createdAt: tsToIso(d.createdAt),
        };
      });
      blocks = blkSnap.docs.map((item) => {
        const d = item.data();
        return {
          id: item.id,
          ownerId: String(d.ownerId),
          blockedUid: String(d.blockedUid),
          blockedUsername: String(d.blockedUsername || ''),
          createdAt: tsToIso(d.createdAt),
        };
      });
    } catch (err) {
      console.warn('Some social collections failed to load:', err);
    }

    setBlockedUsers(blocks);

    // Load messages for conversations
    const messagesByConv: AppDataSnapshot['messagesByConv'] = {};
    for (const c of conversations) {
      try {
        const mSnap = await getDocs(query(collection(db, 'conversations', c.id, 'messages'), orderBy('createdAt', 'asc'), limit(50)));
        messagesByConv[c.id] = mSnap.docs.map((m) => {
          const md = m.data();
          return {
            id: m.id,
            senderId: String(md.senderId),
            senderName: String(md.senderName || 'Friend'),
            text: String(md.text || ''),
            kind: (md.kind as ChatMessage['kind']) || 'text',
            mediaUrl: typeof md.mediaUrl === 'string' ? md.mediaUrl : undefined,
            durationSec: typeof md.durationSec === 'number' ? md.durationSec : undefined,
            createdAt: tsToIso(md.createdAt),
          };
        });
      } catch {
        messagesByConv[c.id] = [];
      }
    }

    diaryEntries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    moodEntries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    aiMessages.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    notifications.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    setData({
      diaryEntries,
      moodEntries,
      happinessNotes,
      timeCapsules,
      goals,
      aiMessages:
        aiMessages.length > 0
          ? aiMessages
          : [
              {
                id: 'welcome',
                ownerId: uid,
                role: 'assistant',
                mode: 'bestie',
                text: "Hey! I'm VITA AI — your warm AI companion (not a human). I'm here whenever you want to chat, vent, brainstorm, study, or share a laugh.",
                createdAt: new Date().toISOString(),
              },
            ],
      aiMemories,
      pet,
      garden,
      gardenPlants,
      friendRequests,
      friendships,
      conversations,
      messagesByConv,
      posts,
      notifications,
    });
  }, [fontScale, themeMode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFirebaseUser(u);
      if (u) {
        setIsDemo(false);
        await loadFirebaseUserData(u);
        if (['landing', 'login', 'signup', 'forgot'].includes(readRouteFromHash())) {
          navigate('dashboard');
        }
      } else {
        // Check if user explicitly entered Demo Mode before
        const savedDemo = localStorage.getItem(DEMO_STORAGE_KEY);
        if (savedDemo) {
          try {
            const parsed = JSON.parse(savedDemo);
            if (parsed.profile && parsed.data) {
              setIsDemo(true);
              setProfile(parsed.profile);
              setSettings(parsed.settings || makeDefaultSettings('demo-user', 'demo@local'));
              setDiaryUnlocked(!parsed.settings?.pinEnabled);
              setData(parsed.data);
              setAuthReady(true);
              return;
            }
          } catch {
            localStorage.removeItem(DEMO_STORAGE_KEY);
          }
        }
        setProfile(null);
        setSettings(null);
        setData(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [loadFirebaseUserData, navigate]);

  const enterDemoMode = useCallback(() => {
    const existing = localStorage.getItem(DEMO_STORAGE_KEY);
    if (existing) {
      try {
        const parsed = JSON.parse(existing);
        setIsDemo(true);
        setProfile(parsed.profile);
        setSettings(parsed.settings);
        setData(parsed.data);
        setDiaryUnlocked(!parsed.settings?.pinEnabled);
        navigate('dashboard');
        toast('Opened Local Demo Mode (saved only in this browser).', 'info');
        return;
      } catch {
        // recreate fresh
      }
    }
    const p = createDemoProfile();
    const s = makeDefaultSettings(p.uid, 'demo@vitabella.local');
    const d = createDemoSnapshot(p.uid, p.displayName);
    setIsDemo(true);
    setProfile(p);
    setSettings(s);
    setData(d);
    setDiaryUnlocked(true);
    persistDemo(p, s, d);
    navigate('dashboard');
    toast('Welcome to Demo Mode! Data stays only in this browser.', 'info');
  }, [navigate, persistDemo, toast]);

  const loginWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      localStorage.removeItem(DEMO_STORAGE_KEY);
      toast('Signed in with Google!', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      toast(msg, 'error');
    }
  }, [toast]);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      localStorage.removeItem(DEMO_STORAGE_KEY);
      toast('Welcome back!', 'success');
      return { ok: true };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        return { ok: false, error: 'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In or Demo Mode, or enable Email/Password under Authentication → Sign-in method.' };
      }
      return { ok: false, error: err instanceof Error ? err.message : 'Sign-in failed.' };
    }
  }, [toast]);

  const signupWithEmail = useCallback(async (email: string, password: string, displayName: string, username: string) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await sendEmailVerification(cred.user).catch(() => {});
      const uname = username.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || `user${cred.user.uid.slice(0, 4)}`;
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        username: uname,
        usernameLower: uname,
        displayName: displayName.trim().slice(0, 60) || uname,
        bio: '',
        avatarId: 'lavender',
        photoUrl: '',
        themeAccent: 'violet',
        showOnlineStatus: true,
        isPrivateProfile: false,
        allowFriendRequests: true,
        moodVisibility: 'private',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      localStorage.removeItem(DEMO_STORAGE_KEY);
      navigate('onboarding');
      toast('Account created! Check your email to verify.', 'success');
      return { ok: true };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        return { ok: false, error: 'Email/Password sign-up is not yet enabled in Firebase Console. Use Google Sign-In or Demo Mode, or enable Email/Password under Authentication → Sign-in method.' };
      }
      return { ok: false, error: err instanceof Error ? err.message : 'Could not create account.' };
    }
  }, [navigate, toast]);

  const resetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, error: err instanceof Error ? err.message : 'Could not send reset email.' };
    }
  }, []);

  const logout = useCallback(async () => {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    setIsDemo(false);
    setProfile(null);
    setSettings(null);
    setData(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
    navigate('landing');
    toast('Signed out safely.', 'info');
  }, [navigate, toast]);

  const commit = useCallback(
    (updater: (prev: AppDataSnapshot) => AppDataSnapshot, nextP?: UserProfile, nextS?: PrivateSettings) => {
      setData((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (isDemo && (nextP || profile) && (nextS || settings)) {
          persistDemo(nextP || profile!, nextS || settings!, next);
        }
        return next;
      });
    },
    [isDemo, persistDemo, profile, settings],
  );

  // Profile & Settings
  const updateProfile = useCallback(async (patch: Partial<UserProfile>) => {
    if (!profile) return;
    const merged: UserProfile = {
      ...profile,
      ...patch,
      usernameLower: (patch.username ?? profile.username).toLowerCase(),
      updatedAt: new Date().toISOString(),
    };
    setProfile(merged);
    if (patch.themeAccent) setAccentState(patch.themeAccent);
    if (isDemo && settings && data) {
      persistDemo(merged, settings, data);
    } else if (!isDemo) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          username: merged.username.slice(0, 32),
          usernameLower: merged.usernameLower.slice(0, 32),
          displayName: merged.displayName.slice(0, 60),
          bio: merged.bio.slice(0, 280),
          avatarId: merged.avatarId,
          photoUrl: (merged.photoUrl || '').slice(0, 1000),
          themeAccent: merged.themeAccent,
          showOnlineStatus: merged.showOnlineStatus,
          isPrivateProfile: merged.isPrivateProfile,
          allowFriendRequests: merged.allowFriendRequests,
          moodVisibility: 'private',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    }
    toast('Profile updated.', 'success');
  }, [data, isDemo, persistDemo, profile, settings, toast]);

  const updateSettings = useCallback(async (patch: Partial<PrivateSettings>) => {
    if (!profile || !settings) return;
    const merged: PrivateSettings = { ...settings, ...patch, updatedAt: new Date().toISOString() };
    setSettings(merged);
    if (patch.themeMode) setThemeModeState(patch.themeMode);
    if (patch.fontScale) setFontScaleState(patch.fontScale);
    if (isDemo && data) {
      persistDemo(profile, merged, data);
    } else if (!isDemo) {
      try {
        await setDoc(doc(db, 'users', profile.uid, 'private', 'settings'), {
          ...merged,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}/private/settings`);
      }
    }
  }, [data, isDemo, persistDemo, profile, settings]);

  const unlockDiary = useCallback(async (pin: string) => {
    if (!settings?.pinEnabled || !settings.pinHash) {
      setDiaryUnlocked(true);
      return true;
    }
    const h = await hashPin(pin);
    if (h === settings.pinHash) {
      setDiaryUnlocked(true);
      return true;
    }
    return false;
  }, [settings]);

  const lockDiary = useCallback(() => {
    if (settings?.pinEnabled) setDiaryUnlocked(false);
  }, [settings]);

  const setDiaryPin = useCallback(async (pin: string | null) => {
    if (!pin) {
      await updateSettings({ pinEnabled: false, pinHash: '' });
      setDiaryUnlocked(true);
      toast('Diary PIN lock disabled.', 'info');
      return;
    }
    const h = await hashPin(pin);
    await updateSettings({ pinEnabled: true, pinHash: h });
    setDiaryUnlocked(true);
    toast('Diary PIN lock enabled.', 'success');
  }, [toast, updateSettings]);

  // Diary CRUD
  const saveDiaryEntry = useCallback(async (entry: Omit<DiaryEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
    if (!profile) return '';
    const id = existingId || makeId('diary');
    const now = new Date().toISOString();
    const record: DiaryEntry = {
      ...entry,
      id,
      ownerId: profile.uid,
      stickers: entry.stickers.slice(0, 10),
      createdAt: existingId ? data?.diaryEntries.find((e) => e.id === existingId)?.createdAt || now : now,
      updatedAt: now,
    };
    commit((prev) => {
      const rest = prev.diaryEntries.filter((e) => e.id !== id);
      return { ...prev, diaryEntries: [record, ...rest] };
    });
    if (!isDemo) {
      try {
        const ref = doc(db, 'users', profile.uid, 'diaryEntries', id);
        if (existingId) {
          await updateDoc(ref, {
            title: record.title.slice(0, 160),
            content: record.content.slice(0, 20000),
            mood: record.mood,
            dateKey: record.dateKey,
            isDraft: record.isDraft,
            isFavorite: record.isFavorite,
            stickers: record.stickers,
            photoUrl: (record.photoUrl || '').slice(0, 1000),
            audioTranscript: (record.audioTranscript || '').slice(0, 10000),
            audioDurationSec: record.audioDurationSec || 0,
            hasAudio: Boolean(record.hasAudio),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: profile.uid,
            title: record.title.slice(0, 160),
            content: record.content.slice(0, 20000),
            mood: record.mood,
            dateKey: record.dateKey,
            isDraft: record.isDraft,
            isFavorite: record.isFavorite,
            stickers: record.stickers,
            photoUrl: (record.photoUrl || '').slice(0, 1000),
            audioTranscript: (record.audioTranscript || '').slice(0, 10000),
            audioDurationSec: record.audioDurationSec || 0,
            hasAudio: Boolean(record.hasAudio),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}/diaryEntries/${id}`);
      }
    }
    toast(entry.isDraft ? 'Draft saved privately.' : 'Diary entry saved privately.', 'success');
    return id;
  }, [commit, data?.diaryEntries, isDemo, profile, toast]);

  const deleteDiaryEntry = useCallback(async (id: string) => {
    if (!profile) return;
    commit((prev) => ({ ...prev, diaryEntries: prev.diaryEntries.filter((e) => e.id !== id) }));
    if (!isDemo) {
      try {
        await deleteDoc(doc(db, 'users', profile.uid, 'diaryEntries', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${profile.uid}/diaryEntries/${id}`);
      }
    }
    toast('Diary entry deleted.', 'info');
  }, [commit, isDemo, profile, toast]);

  // Mood
  const logMood = useCallback(async (mood: MoodId, note: string, reflection: string, intensity: number) => {
    if (!profile) return;
    const id = makeId('mood');
    const record: MoodEntry = {
      id,
      ownerId: profile.uid,
      mood,
      note: note.slice(0, 1000),
      reflection: reflection.slice(0, 2000),
      intensity: Math.max(1, Math.min(5, intensity)),
      dateKey: todayKey(),
      createdAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, moodEntries: [record, ...prev.moodEntries] }));
    if (!isDemo) {
      try {
        await setDoc(doc(db, 'users', profile.uid, 'moodEntries', id), {
          ownerId: profile.uid,
          mood: record.mood,
          note: record.note,
          reflection: record.reflection,
          intensity: record.intensity,
          dateKey: record.dateKey,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/moodEntries/${id}`);
      }
    }
    toast('Mood saved privately.', 'success');
  }, [commit, isDemo, profile, toast]);

  // Happiness Jar
  const addHappinessNote = useCallback(async (category: HappinessNote['category'], content: string, colorTone: HappinessNote['colorTone']) => {
    if (!profile) return;
    const id = makeId('joy');
    const record: HappinessNote = {
      id,
      ownerId: profile.uid,
      category,
      content: content.trim().slice(0, 1000),
      colorTone,
      createdAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, happinessNotes: [record, ...prev.happinessNotes] }));
    if (!isDemo) {
      try {
        await setDoc(doc(db, 'users', profile.uid, 'happinessNotes', id), {
          ownerId: profile.uid,
          category: record.category,
          content: record.content,
          colorTone: record.colorTone,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/happinessNotes/${id}`);
      }
    }
    toast('Saved to your Happiness Jar!', 'success');
  }, [commit, isDemo, profile, toast]);

  const deleteHappinessNote = useCallback(async (id: string) => {
    if (!profile) return;
    commit((prev) => ({ ...prev, happinessNotes: prev.happinessNotes.filter((n) => n.id !== id) }));
    if (!isDemo) {
      try {
        await deleteDoc(doc(db, 'users', profile.uid, 'happinessNotes', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${profile.uid}/happinessNotes/${id}`);
      }
    }
  }, [commit, isDemo, profile]);

  // Time Capsule
  const createTimeCapsule = useCallback(async (title: string, message: string, unlockDate: string, photoUrl?: string) => {
    if (!profile) return;
    const id = makeId('cap');
    const record: TimeCapsule = {
      id,
      ownerId: profile.uid,
      title: title.trim().slice(0, 140),
      message: message.trim().slice(0, 10000),
      unlockDate,
      isOpened: false,
      photoUrl: photoUrl?.slice(0, 1000),
      createdAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, timeCapsules: [record, ...prev.timeCapsules] }));
    if (!isDemo) {
      try {
        await setDoc(doc(db, 'users', profile.uid, 'timeCapsules', id), {
          ownerId: profile.uid,
          title: record.title,
          message: record.message,
          unlockDate: record.unlockDate,
          isOpened: false,
          photoUrl: record.photoUrl || '',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/timeCapsules/${id}`);
      }
    }
    toast('Time capsule sealed for the future!', 'success');
  }, [commit, isDemo, profile, toast]);

  const openTimeCapsule = useCallback(async (id: string) => {
    if (!profile || !data) return false;
    const cap = data.timeCapsules.find((c) => c.id === id);
    if (!cap) return false;
    if (cap.unlockDate > todayKey()) {
      toast(`Still sealed until ${cap.unlockDate}.`, 'error');
      return false;
    }
    commit((prev) => ({
      ...prev,
      timeCapsules: prev.timeCapsules.map((c) => (c.id === id ? { ...c, isOpened: true } : c)),
    }));
    if (!isDemo) {
      try {
        await updateDoc(doc(db, 'users', profile.uid, 'timeCapsules', id), { isOpened: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}/timeCapsules/${id}`);
      }
    }
    return true;
  }, [commit, data, isDemo, profile, toast]);

  const deleteTimeCapsule = useCallback(async (id: string) => {
    if (!profile) return;
    commit((prev) => ({ ...prev, timeCapsules: prev.timeCapsules.filter((c) => c.id !== id) }));
    if (!isDemo) {
      try {
        await deleteDoc(doc(db, 'users', profile.uid, 'timeCapsules', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${profile.uid}/timeCapsules/${id}`);
      }
    }
  }, [commit, isDemo, profile]);

  // Goals
  const saveGoal = useCallback(async (goal: Partial<PersonalGoal> & { title: string }, existingId?: string) => {
    if (!profile) return;
    const id = existingId || makeId('goal');
    const now = new Date().toISOString();
    const prevGoal = data?.goals.find((g) => g.id === existingId);
    const record: PersonalGoal = {
      id,
      ownerId: profile.uid,
      title: goal.title.slice(0, 140),
      description: (goal.description ?? prevGoal?.description ?? '').slice(0, 1000),
      deadline: (goal.deadline ?? prevGoal?.deadline ?? '').slice(0, 16),
      progress: Math.max(0, Math.min(100, goal.progress ?? prevGoal?.progress ?? 0)),
      completed: goal.completed ?? prevGoal?.completed ?? false,
      isDailyHabit: goal.isDailyHabit ?? prevGoal?.isDailyHabit ?? false,
      streak: goal.streak ?? prevGoal?.streak ?? 0,
      createdAt: prevGoal?.createdAt || now,
      updatedAt: now,
    };
    commit((prev) => {
      const exists = prev.goals.some((g) => g.id === id);
      return {
        ...prev,
        goals: exists ? prev.goals.map((g) => (g.id === id ? record : g)) : [record, ...prev.goals],
      };
    });
    if (!isDemo) {
      try {
        const ref = doc(db, 'users', profile.uid, 'goals', id);
        if (existingId && prevGoal) {
          await updateDoc(ref, {
            title: record.title,
            description: record.description,
            deadline: record.deadline,
            progress: record.progress,
            completed: record.completed,
            isDailyHabit: record.isDailyHabit,
            streak: record.streak,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: profile.uid,
            title: record.title,
            description: record.description,
            deadline: record.deadline,
            progress: record.progress,
            completed: record.completed,
            isDailyHabit: record.isDailyHabit,
            streak: record.streak,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}/goals/${id}`);
      }
    }
  }, [commit, data?.goals, isDemo, profile]);

  const deleteGoal = useCallback(async (id: string) => {
    if (!profile) return;
    commit((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }));
    if (!isDemo) {
      try {
        await deleteDoc(doc(db, 'users', profile.uid, 'goals', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${profile.uid}/goals/${id}`);
      }
    }
  }, [commit, isDemo, profile]);

  // VITA AI
  const sendAiMessage = useCallback(async (text: string, mode: AiMode) => {
    if (!profile || !data) return { ok: false, error: 'Please sign in first.' };
    const userMsg: AiMessage = {
      id: makeId('aiu'),
      ownerId: profile.uid,
      role: 'user',
      mode,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, aiMessages: [...prev.aiMessages, userMsg] }));
    if (!isDemo) {
      await setDoc(doc(db, 'users', profile.uid, 'aiConversations', userMsg.id), {
        ownerId: profile.uid,
        role: 'user',
        mode,
        text: userMsg.text.slice(0, 8000),
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }

    try {
      const res = await fetch('/api/vita-ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg.text,
          mode,
          history: data.aiMessages.slice(-10).map((m) => ({ role: m.role, text: m.text })),
          memories: settings?.aiMemoryEnabled ? data.aiMemories.map((m) => m.fact) : [],
          memoryEnabled: Boolean(settings?.aiMemoryEnabled),
          userName: profile.displayName,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        return { ok: false, error: payload.error || 'VITA AI could not respond.' };
      }
      const botMsg: AiMessage = {
        id: makeId('aib'),
        ownerId: profile.uid,
        role: 'assistant',
        mode,
        text: String(payload.reply),
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({ ...prev, aiMessages: [...prev.aiMessages, botMsg] }));
      if (!isDemo) {
        await setDoc(doc(db, 'users', profile.uid, 'aiConversations', botMsg.id), {
          ownerId: profile.uid,
          role: 'assistant',
          mode,
          text: botMsg.text.slice(0, 8000),
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
      return { ok: true, reply: botMsg.text };
    } catch {
      return { ok: false, error: 'Network error reaching VITA AI server.' };
    }
  }, [commit, data, isDemo, profile, settings?.aiMemoryEnabled]);

  const clearAiHistory = useCallback(async () => {
    if (!profile || !data) return;
    const oldIds = data.aiMessages.map((m) => m.id);
    const welcome: AiMessage = {
      id: makeId('aiw'),
      ownerId: profile.uid,
      role: 'assistant',
      mode: 'bestie',
      text: "Fresh page! I'm VITA AI, your AI companion. What's on your mind today?",
      createdAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, aiMessages: [welcome] }));
    if (!isDemo) {
      for (const id of oldIds) {
        await deleteDoc(doc(db, 'users', profile.uid, 'aiConversations', id)).catch(() => {});
      }
    }
    toast('Conversation cleared.', 'info');
  }, [commit, data, isDemo, profile, toast]);

  const addAiMemory = useCallback(async (fact: string) => {
    if (!profile || !fact.trim()) return;
    const id = makeId('mem');
    const rec: AiMemory = { id, ownerId: profile.uid, fact: fact.trim().slice(0, 400), createdAt: new Date().toISOString() };
    commit((prev) => ({ ...prev, aiMemories: [rec, ...prev.aiMemories] }));
    if (!isDemo) {
      await setDoc(doc(db, 'users', profile.uid, 'aiMemories', id), {
        ownerId: profile.uid,
        fact: rec.fact,
        createdAt: serverTimestamp(),
      });
    }
    toast('Saved memory item.', 'success');
  }, [commit, isDemo, profile, toast]);

  const deleteAiMemory = useCallback(async (id: string) => {
    if (!profile) return;
    commit((prev) => ({ ...prev, aiMemories: prev.aiMemories.filter((m) => m.id !== id) }));
    if (!isDemo) {
      await deleteDoc(doc(db, 'users', profile.uid, 'aiMemories', id));
    }
  }, [commit, isDemo, profile]);

  // Virtual Pet & Garden
  const updatePet = useCallback(async (patch: Partial<VirtualPet>) => {
    if (!profile || !data) return;
    const nextXp = patch.xp ?? data.pet.xp;
    const nextLevel = Math.max(data.pet.level, Math.floor(nextXp / 100) + 1);
    const updated: VirtualPet = {
      ...data.pet,
      ...patch,
      xp: nextXp,
      level: nextLevel,
      updatedAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, pet: updated }));
    if (!isDemo) {
      await setDoc(doc(db, 'users', profile.uid, 'pet', 'main'), {
        ownerId: profile.uid,
        name: updated.name,
        species: updated.species,
        level: updated.level,
        xp: updated.xp,
        happiness: updated.happiness,
        energy: updated.energy,
        hunger: updated.hunger,
        accessory: updated.accessory,
        unlockedSpecies: updated.unlockedSpecies,
        unlockedAccessories: updated.unlockedAccessories,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
  }, [commit, data, isDemo, profile]);

  const plantFlower = useCallback(async (plantType: GardenPlant['plantType']) => {
    if (!profile) return;
    const id = makeId('plt');
    const plant: GardenPlant = {
      id,
      ownerId: profile.uid,
      plantedBy: profile.uid,
      plantedByName: profile.displayName,
      plantType,
      wateredCount: 1,
      stage: 1,
      createdAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, gardenPlants: [plant, ...prev.gardenPlants] }));
    if (!isDemo) {
      await setDoc(doc(db, 'gardens', profile.uid, 'plants', id), {
        ownerId: profile.uid,
        plantedBy: profile.uid,
        plantedByName: profile.displayName,
        plantType,
        wateredCount: 1,
        stage: 1,
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }
    toast(`Planted a ${plantType} sprout!`, 'success');
  }, [commit, isDemo, profile, toast]);

  const waterGardenPlant = useCallback(async (plantId: string) => {
    if (!profile || !data) return;
    const target = data.gardenPlants.find((p) => p.id === plantId);
    if (!target) return;
    const nextWater = target.wateredCount + 1;
    const nextStage = Math.min(5, Math.floor(nextWater / 2) + 1);
    commit((prev) => ({
      ...prev,
      garden: { ...prev.garden, waterCount: prev.garden.waterCount + 1 },
      gardenPlants: prev.gardenPlants.map((p) =>
        p.id === plantId ? { ...p, wateredCount: nextWater, stage: nextStage } : p,
      ),
    }));
    if (!isDemo) {
      await updateDoc(doc(db, 'gardens', profile.uid, 'plants', plantId), {
        wateredCount: nextWater,
        stage: nextStage,
      }).catch(() => {});
      await updateDoc(doc(db, 'gardens', profile.uid), {
        waterCount: increment(1),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    toast('Watered! Watch it bloom.', 'success');
  }, [commit, data, isDemo, profile, toast]);

  const toggleGardenShared = useCallback(async () => {
    if (!profile || !data) return;
    const next = !data.garden.isShared;
    commit((prev) => ({ ...prev, garden: { ...prev.garden, isShared: next } }));
    if (!isDemo) {
      await updateDoc(doc(db, 'gardens', profile.uid), { isShared: next, updatedAt: serverTimestamp() }).catch(() => {});
    }
    toast(next ? 'Friends can now visit your garden.' : 'Garden set to private.', 'info');
  }, [commit, data, isDemo, profile, toast]);

  // Social & Friends
  const searchUsers = useCallback(async (q: string): Promise<UserProfile[]> => {
    const term = q.trim().toLowerCase();
    if (isDemo) {
      const directory: UserProfile[] = [
        { uid: 'friend-aria', username: 'ariablooms', usernameLower: 'ariablooms', displayName: 'Aria Chen', bio: 'Botanical illustrator & playlist maker', avatarId: 'sky', photoUrl: '', themeAccent: 'violet', showOnlineStatus: true, isPrivateProfile: false, allowFriendRequests: true, moodVisibility: 'private', createdAt: '', updatedAt: '' },
        { uid: 'friend-liam', username: 'liamcoffee', usernameLower: 'liamcoffee', displayName: 'Liam Hayes', bio: 'Coffee walks and indie games', avatarId: 'amber', photoUrl: '', themeAccent: 'coral', showOnlineStatus: true, isPrivateProfile: false, allowFriendRequests: true, moodVisibility: 'private', createdAt: '', updatedAt: '' },
        { uid: 'friend-nina', username: 'ninasky', usernameLower: 'ninasky', displayName: 'Nina Rivera', bio: 'Photography & evening journaling', avatarId: 'berry', photoUrl: '', themeAccent: 'mint', showOnlineStatus: true, isPrivateProfile: false, allowFriendRequests: true, moodVisibility: 'private', createdAt: '', updatedAt: '' },
      ];
      return term ? directory.filter((u) => u.usernameLower.includes(term) || u.displayName.toLowerCase().includes(term)) : directory;
    }
    try {
      const snap = await getDocs(query(collection(db, 'users'), where('isPrivateProfile', '==', false), limit(30)));
      const all = snap.docs
        .map((d) => d.data() as UserProfile)
        .filter((u) => u.uid !== profile?.uid);
      return term ? all.filter((u) => (u.usernameLower || '').includes(term) || (u.displayName || '').toLowerCase().includes(term)) : all;
    } catch {
      return [];
    }
  }, [isDemo, profile?.uid]);

  const sendFriendRequest = useCallback(async (target: { uid: string; displayName: string; username: string }) => {
    if (!profile) return;
    const id = makeId('fr');
    const req: FriendRequest = {
      id,
      fromUid: profile.uid,
      toUid: target.uid,
      fromName: profile.displayName,
      fromUsername: profile.username,
      toName: target.displayName,
      toUsername: target.username,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, friendRequests: [req, ...prev.friendRequests] }));
    if (!isDemo) {
      await setDoc(doc(db, 'friendRequests', id), {
        fromUid: profile.uid,
        toUid: target.uid,
        fromName: profile.displayName,
        fromUsername: profile.username,
        toName: target.displayName,
        toUsername: target.username,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'notifications', makeId('n')), {
        recipientId: target.uid,
        actorName: profile.displayName,
        type: 'friend_request',
        title: 'New friend request',
        body: `${profile.displayName} (@${profile.username}) wants to connect.`,
        read: false,
        linkPath: 'friend-requests',
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }
    toast(`Friend request sent to ${target.displayName}.`, 'success');
  }, [commit, isDemo, profile, toast]);

  const respondFriendRequest = useCallback(async (reqId: string, action: 'accepted' | 'rejected') => {
    if (!profile || !data) return;
    const req = data.friendRequests.find((r) => r.id === reqId);
    if (!req) return;
    const fsId = [req.fromUid, req.toUid].sort().join('_');
    commit((prev) => ({
      ...prev,
      friendRequests: prev.friendRequests.map((r) => (r.id === reqId ? { ...r, status: action } : r)),
      friendships:
        action === 'accepted'
          ? [
              ...prev.friendships,
              {
                id: fsId,
                userA: req.fromUid,
                userB: req.toUid,
                users: [req.fromUid, req.toUid],
                friendName: req.fromName,
                friendUsername: req.fromUsername,
                friendAvatar: 'lavender',
                createdAt: new Date().toISOString(),
              },
            ]
          : prev.friendships,
    }));
    if (!isDemo) {
      const batch = writeBatch(db);
      batch.update(doc(db, 'friendRequests', reqId), { status: action, updatedAt: serverTimestamp() });
      if (action === 'accepted') {
        batch.set(doc(db, 'friendships', fsId), {
          userA: req.fromUid,
          userB: req.toUid,
          users: [req.fromUid, req.toUid],
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    toast(action === 'accepted' ? `You are now friends with ${req.fromName}!` : 'Request declined.', 'success');
  }, [commit, data, isDemo, profile, toast]);

  const removeFriendship = useCallback(async (friendshipId: string) => {
    commit((prev) => ({ ...prev, friendships: prev.friendships.filter((f) => f.id !== friendshipId) }));
    if (!isDemo) {
      await deleteDoc(doc(db, 'friendships', friendshipId)).catch(() => {});
    }
    toast('Friend removed.', 'info');
  }, [commit, isDemo, toast]);

  const blockUser = useCallback(async (targetUid: string, targetUsername: string) => {
    if (!profile) return;
    const id = makeId('blk');
    const rec: BlockedUser = { id, ownerId: profile.uid, blockedUid: targetUid, blockedUsername: targetUsername, createdAt: new Date().toISOString() };
    setBlockedUsers((prev) => [rec, ...prev]);
    if (!isDemo) {
      await setDoc(doc(db, 'blockedUsers', id), {
        ownerId: profile.uid,
        blockedUid: targetUid,
        blockedUsername: targetUsername,
        createdAt: serverTimestamp(),
      });
    }
    toast(`Blocked @${targetUsername}.`, 'info');
  }, [isDemo, profile, toast]);

  const unblockUser = useCallback(async (blockId: string) => {
    setBlockedUsers((prev) => prev.filter((b) => b.id !== blockId));
    if (!isDemo) {
      await deleteDoc(doc(db, 'blockedUsers', blockId)).catch(() => {});
    }
    toast('User unblocked.', 'info');
  }, [isDemo, toast]);

  const reportItem = useCallback(async (targetType: 'user' | 'post' | 'message', targetId: string, reason: string, details = '') => {
    if (!profile) return;
    if (!isDemo) {
      await setDoc(doc(db, 'reports', makeId('rep')), {
        reporterId: profile.uid,
        targetType,
        targetId: targetId.slice(0, 128),
        reason: reason.slice(0, 200),
        details: details.slice(0, 1000),
        createdAt: serverTimestamp(),
      });
    }
    toast('Report submitted. Thank you for keeping Vita Bella kind.', 'success');
  }, [isDemo, profile, toast]);

  // Messaging
  const ensureDmConversation = useCallback(async (friendUid: string, friendName: string) => {
    if (!profile || !data) return '';
    const existing = data.conversations.find((c) => c.type === 'dm' && c.participantIds.includes(friendUid));
    if (existing) {
      setActiveConvId(existing.id);
      return existing.id;
    }
    const id = `dm_${[profile.uid, friendUid].sort().join('_')}`.slice(0, 120);
    const conv: Conversation = {
      id,
      type: 'dm',
      title: friendName,
      createdBy: profile.uid,
      participantIds: [profile.uid, friendUid],
      lastMessageText: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, conversations: [conv, ...prev.conversations], messagesByConv: { ...prev.messagesByConv, [id]: [] } }));
    if (!isDemo) {
      await setDoc(doc(db, 'conversations', id), {
        type: 'dm',
        title: friendName.slice(0, 80),
        createdBy: profile.uid,
        participantIds: [profile.uid, friendUid],
        lastMessageText: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    setActiveConvId(id);
    return id;
  }, [commit, data, isDemo, profile]);

  const createGroupConversation = useCallback(async (title: string, memberIds: string[]) => {
    if (!profile) return '';
    const id = makeId('grp');
    const participants = Array.from(new Set([profile.uid, ...memberIds]));
    const conv: Conversation = {
      id,
      type: 'group',
      title: title.trim().slice(0, 80),
      createdBy: profile.uid,
      participantIds: participants.length >= 2 ? participants : [profile.uid, 'friend-hana'],
      lastMessageText: 'Group created',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, conversations: [conv, ...prev.conversations], messagesByConv: { ...prev.messagesByConv, [id]: [] } }));
    if (!isDemo) {
      await setDoc(doc(db, 'conversations', id), {
        type: 'group',
        title: conv.title,
        createdBy: profile.uid,
        participantIds: conv.participantIds,
        lastMessageText: 'Group created',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    setActiveConvId(id);
    toast('Group chat created!', 'success');
    return id;
  }, [commit, isDemo, profile, toast]);

  const sendChatMessage = useCallback(async (convId: string, text: string, kind: ChatMessage['kind'] = 'text', mediaUrl?: string, durationSec?: number) => {
    if (!profile) return;
    const msg: ChatMessage = {
      id: makeId('msg'),
      senderId: profile.uid,
      senderName: profile.displayName,
      text: text.slice(0, 4000),
      kind,
      mediaUrl: mediaUrl?.slice(0, 1000),
      durationSec,
      createdAt: new Date().toISOString(),
    };
    commit((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === convId ? { ...c, lastMessageText: kind === 'sticker' ? `Sticker ${text}` : kind === 'voice' ? 'Voice message' : text.slice(0, 120), updatedAt: msg.createdAt } : c,
      ),
      messagesByConv: { ...prev.messagesByConv, [convId]: [...(prev.messagesByConv[convId] || []), msg] },
    }));
    realtime.send({ type: 'chat:message', convId, message: msg });
    if (!isDemo) {
      await setDoc(doc(db, 'conversations', convId, 'messages', msg.id), {
        senderId: profile.uid,
        senderName: profile.displayName,
        text: msg.text,
        kind: msg.kind,
        mediaUrl: msg.mediaUrl || '',
        durationSec: msg.durationSec || 0,
        createdAt: serverTimestamp(),
      }).catch(() => {});
      await updateDoc(doc(db, 'conversations', convId), {
        lastMessageText: msg.text.slice(0, 160),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
  }, [commit, isDemo, profile]);

  const deleteChatMessage = useCallback(async (convId: string, msgId: string) => {
    commit((prev) => ({
      ...prev,
      messagesByConv: {
        ...prev.messagesByConv,
        [convId]: (prev.messagesByConv[convId] || []).filter((m) => m.id !== msgId),
      },
    }));
    if (!isDemo) {
      await deleteDoc(doc(db, 'conversations', convId, 'messages', msgId)).catch(() => {});
    }
  }, [commit, isDemo]);

  // Little Moments Social Feed (ALWAYS strictly manual & separate from Diary)
  const createPost = useCallback(async (content: string, category: SocialPost['category'], visibility: SocialPost['visibility'], photoUrl?: string) => {
    if (!profile) return;
    const id = makeId('post');
    const post: SocialPost = {
      id,
      authorId: profile.uid,
      authorName: profile.displayName,
      authorUsername: profile.username,
      authorAvatar: profile.avatarId,
      content: content.trim().slice(0, 2000),
      category,
      photoUrl: photoUrl?.slice(0, 1000),
      visibility,
      likeCount: 0,
      commentCount: 0,
      likedByMe: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, posts: [post, ...prev.posts] }));
    if (!isDemo) {
      await setDoc(doc(db, 'posts', id), {
        authorId: profile.uid,
        authorName: profile.displayName,
        authorUsername: profile.username,
        authorAvatar: profile.avatarId,
        content: post.content,
        category,
        photoUrl: post.photoUrl || '',
        visibility,
        likeCount: 0,
        commentCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    toast('Shared to Little Moments.', 'success');
  }, [commit, isDemo, profile, toast]);

  const toggleLikePost = useCallback(async (postId: string, reaction = '💜') => {
    if (!profile || !data) return;
    const post = data.posts.find((p) => p.id === postId);
    if (!post) return;
    const nextLiked = !post.likedByMe;
    commit((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, likedByMe: nextLiked, myReaction: nextLiked ? reaction : undefined, likeCount: Math.max(0, p.likeCount + (nextLiked ? 1 : -1)) } : p,
      ),
    }));
    if (!isDemo) {
      const batch = writeBatch(db);
      const likeRef = doc(db, 'posts', postId, 'likes', profile.uid);
      if (nextLiked) {
        batch.set(likeRef, { userId: profile.uid, reaction, createdAt: serverTimestamp() });
        batch.update(doc(db, 'posts', postId), { likeCount: increment(1), updatedAt: serverTimestamp() });
      } else {
        batch.delete(likeRef);
        batch.update(doc(db, 'posts', postId), { likeCount: increment(-1), updatedAt: serverTimestamp() });
      }
      await batch.commit().catch(() => {});
    }
  }, [commit, data, isDemo, profile]);

  const deletePost = useCallback(async (postId: string) => {
    commit((prev) => ({ ...prev, posts: prev.posts.filter((p) => p.id !== postId) }));
    if (!isDemo) {
      await deleteDoc(doc(db, 'posts', postId)).catch(() => {});
    }
    toast('Post deleted.', 'info');
  }, [commit, isDemo, toast]);

  const addPostComment = useCallback(async (postId: string, text: string) => {
    if (!profile) return;
    commit((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => (p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p)),
    }));
    if (!isDemo) {
      const cid = makeId('c');
      const batch = writeBatch(db);
      batch.set(doc(db, 'posts', postId, 'comments', cid), {
        authorId: profile.uid,
        authorName: profile.displayName,
        text: text.trim().slice(0, 800),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'posts', postId), { commentCount: increment(1), updatedAt: serverTimestamp() });
      await batch.commit().catch(() => {});
    }
  }, [commit, isDemo, profile]);

  const loadPostComments = useCallback(async (postId: string) => {
    if (isDemo) return [];
    try {
      const snap = await getDocs(query(collection(db, 'posts', postId, 'comments'), orderBy('createdAt', 'asc'), limit(30)));
      return snap.docs.map((d) => {
        const x = d.data();
        return { id: d.id, authorId: String(x.authorId), authorName: String(x.authorName), text: String(x.text), createdAt: tsToIso(x.createdAt) };
      });
    } catch {
      return [];
    }
  }, [isDemo]);

  const markNotificationRead = useCallback(async (id: string) => {
    commit((prev) => ({ ...prev, notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
    if (!isDemo) {
      await updateDoc(doc(db, 'notifications', id), { read: true }).catch(() => {});
    }
  }, [commit, isDemo]);

  const markAllNotificationsRead = useCallback(async () => {
    if (!data) return;
    commit((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) }));
    if (!isDemo) {
      for (const n of data.notifications.filter((x) => !x.read)) {
        await updateDoc(doc(db, 'notifications', n.id), { read: true }).catch(() => {});
      }
    }
    toast('All caught up!', 'success');
  }, [commit, data, isDemo, toast]);

  const exportAllData = useCallback(() => {
    if (!profile || !data) return;
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), profile, diaryEntries: data.diaryEntries, moodEntries: data.moodEntries, happinessNotes: data.happinessNotes, timeCapsules: data.timeCapsules, goals: data.goals }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vita-bella-export-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Private data exported as JSON.', 'success');
  }, [data, profile, toast]);

  const deleteAllDiaryData = useCallback(async () => {
    if (!profile || !data) return;
    const ids = data.diaryEntries.map((e) => e.id);
    commit((prev) => ({ ...prev, diaryEntries: [] }));
    if (!isDemo) {
      for (const id of ids) {
        await deleteDoc(doc(db, 'users', profile.uid, 'diaryEntries', id)).catch(() => {});
      }
    }
    toast('All diary entries permanently deleted.', 'info');
  }, [commit, data, isDemo, profile, toast]);

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        authReady,
        isDemo,
        firebaseUser,
        profile,
        settings,
        data,
        blockedUsers,
        diaryUnlocked,
        onlineUserIds,
        activeConvId,
        setActiveConvId,
        toasts,
        toast,
        dismissToast,
        themeMode,
        accent,
        fontScale,
        setThemeMode,
        setAccent,
        setFontScale,
        loginWithGoogle,
        loginWithEmail,
        signupWithEmail,
        resetPassword,
        enterDemoMode,
        logout,
        updateProfile,
        updateSettings,
        unlockDiary,
        lockDiary,
        setDiaryPin,
        saveDiaryEntry,
        deleteDiaryEntry,
        logMood,
        addHappinessNote,
        deleteHappinessNote,
        createTimeCapsule,
        openTimeCapsule,
        deleteTimeCapsule,
        saveGoal,
        deleteGoal,
        sendAiMessage,
        clearAiHistory,
        addAiMemory,
        deleteAiMemory,
        updatePet,
        plantFlower,
        waterGardenPlant,
        toggleGardenShared,
        searchUsers,
        sendFriendRequest,
        respondFriendRequest,
        removeFriendship,
        blockUser,
        unblockUser,
        reportItem,
        ensureDmConversation,
        createGroupConversation,
        sendChatMessage,
        deleteChatMessage,
        createPost,
        toggleLikePost,
        deletePost,
        addPostComment,
        loadPostComments,
        markNotificationRead,
        markAllNotificationsRead,
        exportAllData,
        deleteAllDiaryData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
