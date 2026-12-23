import type {
  AiMemory,
  AiMessage,
  AppNotification,
  Conversation,
  DiaryEntry,
  FriendRequest,
  Friendship,
  Garden,
  GardenPlant,
  HappinessNote,
  MoodEntry,
  PersonalGoal,
  PrivateSettings,
  SocialPost,
  TimeCapsule,
  UserProfile,
  VirtualPet,
} from './types';
import { todayKey } from './constants';

export interface AppDataSnapshot {
  diaryEntries: DiaryEntry[];
  moodEntries: MoodEntry[];
  happinessNotes: HappinessNote[];
  timeCapsules: TimeCapsule[];
  goals: PersonalGoal[];
  aiMessages: AiMessage[];
  aiMemories: AiMemory[];
  pet: VirtualPet;
  garden: Garden;
  gardenPlants: GardenPlant[];
  friendRequests: FriendRequest[];
  friendships: Friendship[];
  conversations: Conversation[];
  messagesByConv: Record<string, { id: string; senderId: string; senderName: string; text: string; kind: 'text' | 'image' | 'sticker' | 'voice'; mediaUrl?: string; durationSec?: number; createdAt: string; reactions?: Record<string, string[]> }[]>;
  posts: SocialPost[];
  notifications: AppNotification[];
}

export function makeDefaultPet(uid: string): VirtualPet {
  return {
    id: 'main',
    ownerId: uid,
    name: 'Luna',
    species: 'fennec',
    level: 1,
    xp: 25,
    happiness: 86,
    energy: 80,
    hunger: 75,
    accessory: 'mint-scarf',
    unlockedSpecies: ['fennec', 'bunny'],
    unlockedAccessories: ['mint-scarf'],
    updatedAt: new Date().toISOString(),
  };
}

export function makeDefaultGarden(uid: string, name: string): Garden {
  return {
    ownerId: uid,
    ownerName: name,
    isShared: true,
    theme: 'terrace',
    waterCount: 4,
    updatedAt: new Date().toISOString(),
  };
}

export function makeDefaultSettings(uid: string, email: string): PrivateSettings {
  return {
    uid,
    email,
    pinEnabled: false,
    pinHash: '',
    aiMemoryEnabled: false,
    notifyFriendRequests: true,
    notifyMessages: true,
    notifyGames: true,
    notifySocial: true,
    themeMode: 'light',
    fontScale: 'md',
    updatedAt: new Date().toISOString(),
  };
}

export function createDemoProfile(): UserProfile {
  const now = new Date().toISOString();
  return {
    uid: 'demo-user',
    username: 'mayabells',
    usernameLower: 'mayabells',
    displayName: 'Maya Lin',
    bio: 'Collecting quiet mornings, lavender tea, and good playlists.',
    avatarId: 'lavender',
    photoUrl: '',
    themeAccent: 'violet',
    showOnlineStatus: true,
    isPrivateProfile: false,
    allowFriendRequests: true,
    moodVisibility: 'private',
    createdAt: now,
    updatedAt: now,
  };
}

export function createDemoSnapshot(uid: string, displayName: string): AppDataSnapshot {
  const now = new Date();
  const iso = (daysAgo = 0) => new Date(now.getTime() - daysAgo * 86400000).toISOString();
  const dk = (daysAgo = 0) => {
    const d = new Date(now.getTime() - daysAgo * 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const futureDate = (daysAhead: number) => {
    const d = new Date(now.getTime() + daysAhead * 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  return {
    diaryEntries: [
      {
        id: 'd-1',
        ownerId: uid,
        title: 'Sunday morning light',
        content: 'Woke up before my alarm, opened the window, and let the cool air roll in while making matcha. Writing here feels like clearing off a crowded desk inside my head. Want to carry this calm energy into Monday.',
        mood: 'calm',
        dateKey: dk(0),
        isDraft: false,
        isFavorite: true,
        stickers: ['☕', '🌿'],
        createdAt: iso(0),
        updatedAt: iso(0),
      },
      {
        id: 'd-2',
        ownerId: uid,
        title: 'Small win after a long week',
        content: 'Finally finished organizing my study notes and went for a 20-minute sunset walk with headphones on. Note to self: progress does not have to look dramatic to matter.',
        mood: 'grateful',
        dateKey: dk(2),
        isDraft: false,
        isFavorite: true,
        stickers: ['✨', '🎧'],
        createdAt: iso(2),
        updatedAt: iso(2),
      },
      {
        id: 'd-3',
        ownerId: uid,
        title: 'Late night brainstorm (draft)',
        content: 'Thinking about rearranging my desk corner with a warm lamp and a little vase of dried lavender...',
        mood: 'excited',
        dateKey: dk(4),
        isDraft: true,
        isFavorite: false,
        stickers: ['🌙'],
        createdAt: iso(4),
        updatedAt: iso(4),
      },
    ],
    moodEntries: [
      { id: 'm-1', ownerId: uid, mood: 'calm', note: 'Slow morning matcha', reflection: 'Less rushing changed my whole mood.', intensity: 4, dateKey: dk(0), createdAt: iso(0) },
      { id: 'm-2', ownerId: uid, mood: 'happy', note: 'Caught up with Hana', reflection: 'Laughing for ten minutes resets everything.', intensity: 5, dateKey: dk(1), createdAt: iso(1) },
      { id: 'm-3', ownerId: uid, mood: 'grateful', note: 'Wrapped up my week cleanly', reflection: '', intensity: 5, dateKey: dk(2), createdAt: iso(2) },
      { id: 'm-4', ownerId: uid, mood: 'tired', note: 'Long commute day', reflection: 'Needed an earlier bedtime.', intensity: 2, dateKey: dk(3), createdAt: iso(3) },
      { id: 'm-5', ownerId: uid, mood: 'excited', note: 'Started a new sketchbook', reflection: '', intensity: 4, dateKey: dk(4), createdAt: iso(4) },
      { id: 'm-6', ownerId: uid, mood: 'anxious', note: 'Prep before presentation', reflection: 'Deep breaths helped once I started.', intensity: 2, dateKey: dk(5), createdAt: iso(5) },
      { id: 'm-7', ownerId: uid, mood: 'happy', note: 'Sunny park walk', reflection: '', intensity: 4, dateKey: dk(6), createdAt: iso(6) },
    ],
    happinessNotes: [
      { id: 'h-1', ownerId: uid, category: 'Compliment', content: 'A friend told me my playlists always make road trips feel like a movie.', colorTone: 'lavender', createdAt: iso(1) },
      { id: 'h-2', ownerId: uid, category: 'Happy Moment', content: 'Hearing rain softly tapping the window while wrapped in a blanket.', colorTone: 'mint', createdAt: iso(3) },
      { id: 'h-3', ownerId: uid, category: 'Achievement', content: 'Kept my evening reading habit alive for a full week.', colorTone: 'coral', createdAt: iso(5) },
      { id: 'h-4', ownerId: uid, category: 'Gratitude', content: 'Grateful for warm socks, honest friends, and second chances.', colorTone: 'amber', createdAt: iso(6) },
    ],
    timeCapsules: [
      {
        id: 'tc-1',
        ownerId: uid,
        title: 'Letter to Spring Me',
        message: 'Hey future me — I hope you still protect your quiet Sunday mornings and took at least one spontaneous afternoon trip with your favorite people.',
        unlockDate: futureDate(45),
        isOpened: false,
        createdAt: iso(2),
      },
      {
        id: 'tc-2',
        ownerId: uid,
        title: 'A quick reminder from last month',
        message: 'Remember how nervous you were before starting this chapter? Look how gracefully you figured it out step by step.',
        unlockDate: todayKey(),
        isOpened: false,
        createdAt: iso(30),
      },
    ],
    goals: [
      { id: 'g-1', ownerId: uid, title: 'Read 15 minutes before sleep', description: 'Swap late-night scrolling for a fiction chapter.', deadline: futureDate(14), progress: 70, completed: false, isDailyHabit: true, streak: 5, createdAt: iso(7), updatedAt: iso(0) },
      { id: 'g-2', ownerId: uid, title: 'Drink 2L of water daily', description: 'Keep the ceramic carafe right beside the laptop.', deadline: futureDate(30), progress: 50, completed: false, isDailyHabit: true, streak: 3, createdAt: iso(5), updatedAt: iso(0) },
      { id: 'g-3', ownerId: uid, title: 'Finish cozy photo album', description: 'Pick 20 favorite snapshots from this season.', deadline: futureDate(21), progress: 35, completed: false, isDailyHabit: false, streak: 0, createdAt: iso(10), updatedAt: iso(2) },
    ],
    aiMessages: [
      {
        id: 'ai-1',
        ownerId: uid,
        role: 'assistant',
        mode: 'bestie',
        text: "Hey! I'm VITA AI — your warm AI companion (not a human, always honest about that). Tell me how your day is really going, or pick a mode above whenever you want laughs, calm comfort, or study help.",
        createdAt: iso(0),
      },
    ],
    aiMemories: [],
    pet: makeDefaultPet(uid),
    garden: makeDefaultGarden(uid, displayName),
    gardenPlants: [
      { id: 'gp-1', ownerId: uid, plantedBy: uid, plantedByName: displayName, plantType: 'lavender', wateredCount: 3, stage: 3, createdAt: iso(5) },
      { id: 'gp-2', ownerId: uid, plantedBy: 'friend-hana', plantedByName: 'Hana Sato', plantType: 'cosmos', wateredCount: 2, stage: 2, createdAt: iso(3) },
      { id: 'gp-3', ownerId: uid, plantedBy: uid, plantedByName: displayName, plantType: 'mint', wateredCount: 4, stage: 4, createdAt: iso(6) },
    ],
    friendRequests: [
      {
        id: 'fr-demo-1',
        fromUid: 'friend-sora',
        toUid: uid,
        fromName: 'Sora Patel',
        fromUsername: 'sorasketch',
        toName: displayName,
        toUsername: 'mayabells',
        status: 'pending',
        createdAt: iso(0),
        updatedAt: iso(0),
      },
    ],
    friendships: [
      { id: 'fs-1', userA: uid, userB: 'friend-hana', users: [uid, 'friend-hana'], friendName: 'Hana Sato', friendUsername: 'hanatea', friendAvatar: 'coral', createdAt: iso(12) },
      { id: 'fs-2', userA: uid, userB: 'friend-theo', users: [uid, 'friend-theo'], friendName: 'Theo Brooks', friendUsername: 'theowrites', friendAvatar: 'mint', createdAt: iso(20) },
    ],
    conversations: [
      { id: 'conv-hana', type: 'dm', title: 'Hana Sato', createdBy: uid, participantIds: [uid, 'friend-hana'], lastMessageText: 'Are we playing Would You Rather tonight?', unreadCount: 1, createdAt: iso(10), updatedAt: iso(0) },
      { id: 'conv-group-1', type: 'group', title: 'Sunday Tea Club', createdBy: uid, participantIds: [uid, 'friend-hana', 'friend-theo'], lastMessageText: 'Theo: Bringing matcha cookies!', unreadCount: 0, createdAt: iso(14), updatedAt: iso(1) },
    ],
    messagesByConv: {
      'conv-hana': [
        { id: 'cm-1', senderId: 'friend-hana', senderName: 'Hana Sato', text: 'Hey! Loved your photo in Little Moments today 🌸', kind: 'text', createdAt: iso(0) },
        { id: 'cm-2', senderId: uid, senderName: displayName, text: 'Thank you!! How is your week shaping up?', kind: 'text', createdAt: iso(0) },
        { id: 'cm-3', senderId: 'friend-hana', senderName: 'Hana Sato', text: 'Are we playing Would You Rather tonight?', kind: 'text', createdAt: iso(0) },
      ],
      'conv-group-1': [
        { id: 'cm-g1', senderId: 'friend-theo', senderName: 'Theo Brooks', text: 'Bringing matcha cookies this Sunday!', kind: 'text', createdAt: iso(1) },
        { id: 'cm-g2', senderId: 'friend-hana', senderName: 'Hana Sato', text: 'Count me in — I will bring fresh playlists.', kind: 'text', createdAt: iso(1) },
      ],
    },
    posts: [
      {
        id: 'p-1',
        authorId: 'friend-hana',
        authorName: 'Hana Sato',
        authorUsername: 'hanatea',
        authorAvatar: 'coral',
        content: 'Reminder that buying yourself fresh flowers on an ordinary Tuesday is elite self-care.',
        category: 'moment',
        visibility: 'friends',
        likeCount: 8,
        commentCount: 2,
        likedByMe: false,
        createdAt: iso(0),
        updatedAt: iso(0),
      },
      {
        id: 'p-2',
        authorId: 'friend-theo',
        authorName: 'Theo Brooks',
        authorUsername: 'theowrites',
        authorAvatar: 'mint',
        content: 'Wrapped up my 30-day evening walk streak! My head feels so much clearer.',
        category: 'achievement',
        visibility: 'public',
        likeCount: 14,
        commentCount: 1,
        likedByMe: true,
        myReaction: '🎉',
        createdAt: iso(1),
        updatedAt: iso(1),
      },
    ],
    notifications: [
      {
        id: 'n-1',
        recipientId: uid,
        actorName: 'Sora Patel',
        type: 'friend_request',
        title: 'New friend request',
        body: 'Sora Patel (@sorasketch) wants to join your circle.',
        read: false,
        linkPath: 'friend-requests',
        createdAt: iso(0),
      },
      {
        id: 'n-2',
        recipientId: uid,
        actorName: 'Hana Sato',
        type: 'message',
        title: 'New message from Hana',
        body: 'Are we playing Would You Rather tonight?',
        read: false,
        linkPath: 'private-chat',
        createdAt: iso(0),
      },
    ],
  };
}
