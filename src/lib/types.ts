export type PageRoute =
  | 'landing'
  | 'login'
  | 'signup'
  | 'forgot'
  | 'onboarding'
  | 'dashboard'
  | 'diary'
  | 'voice-diary'
  | 'diary-calendar'
  | 'vita-ai'
  | 'friends'
  | 'friend-requests'
  | 'find-friends'
  | 'private-chat'
  | 'group-chat'
  | 'feed'
  | 'mood'
  | 'games'
  | 'multiplayer'
  | 'pet'
  | 'garden'
  | 'happiness-jar'
  | 'time-capsule'
  | 'goals'
  | 'notifications'
  | 'profile'
  | 'settings';

export type MoodId =
  | 'happy'
  | 'sad'
  | 'excited'
  | 'angry'
  | 'bored'
  | 'anxious'
  | 'calm'
  | 'tired'
  | 'grateful'
  | 'confused';

export type AiMode = 'bestie' | 'comfort' | 'study' | 'funny' | 'advice';

export type AccentTheme = 'violet' | 'coral' | 'mint';
export type FontScale = 'sm' | 'md' | 'lg';

export interface UserProfile {
  uid: string;
  username: string;
  usernameLower: string;
  displayName: string;
  bio: string;
  avatarId: string;
  photoUrl: string;
  themeAccent: AccentTheme;
  showOnlineStatus: boolean;
  isPrivateProfile: boolean;
  allowFriendRequests: boolean;
  moodVisibility: 'private';
  createdAt: string;
  updatedAt: string;
}

export interface PrivateSettings {
  uid: string;
  email: string;
  pinEnabled: boolean;
  pinHash: string;
  aiMemoryEnabled: boolean;
  notifyFriendRequests: boolean;
  notifyMessages: boolean;
  notifyGames: boolean;
  notifySocial: boolean;
  themeMode: 'light' | 'dark';
  fontScale: FontScale;
  updatedAt: string;
}

export interface DiaryEntry {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  mood: MoodId;
  dateKey: string;
  isDraft: boolean;
  isFavorite: boolean;
  stickers: string[];
  photoUrl?: string;
  audioTranscript?: string;
  audioDurationSec?: number;
  hasAudio?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MoodEntry {
  id: string;
  ownerId: string;
  mood: MoodId;
  note: string;
  reflection: string;
  intensity: number;
  dateKey: string;
  createdAt: string;
}

export interface HappinessNote {
  id: string;
  ownerId: string;
  category: 'Happy Moment' | 'Compliment' | 'Memory' | 'Achievement' | 'Gratitude';
  content: string;
  colorTone: 'lavender' | 'coral' | 'mint' | 'amber';
  createdAt: string;
}

export interface TimeCapsule {
  id: string;
  ownerId: string;
  title: string;
  message: string;
  unlockDate: string;
  isOpened: boolean;
  photoUrl?: string;
  createdAt: string;
}

export interface PersonalGoal {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  deadline: string;
  progress: number;
  completed: boolean;
  isDailyHabit: boolean;
  streak: number;
  createdAt: string;
  updatedAt: string;
}

export interface AiMessage {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  mode: AiMode;
  text: string;
  createdAt: string;
}

export interface AiMemory {
  id: string;
  ownerId: string;
  fact: string;
  createdAt: string;
}

export interface VirtualPet {
  id: string;
  ownerId: string;
  name: string;
  species: 'fennec' | 'bunny' | 'cat' | 'shiba' | 'owl';
  level: number;
  xp: number;
  happiness: number;
  energy: number;
  hunger: number;
  accessory: string;
  unlockedSpecies: string[];
  unlockedAccessories: string[];
  updatedAt: string;
}

export interface GardenPlant {
  id: string;
  ownerId: string;
  plantedBy: string;
  plantedByName: string;
  plantType: 'lavender' | 'cosmos' | 'mint' | 'sunflower' | 'tulip' | 'lily';
  wateredCount: number;
  stage: number;
  createdAt: string;
}

export interface Garden {
  ownerId: string;
  ownerName: string;
  isShared: boolean;
  theme: 'meadow' | 'terrace' | 'twilight';
  waterCount: number;
  updatedAt: string;
}

export interface FriendRequest {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  fromUsername: string;
  toName: string;
  toUsername: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface Friendship {
  id: string;
  userA: string;
  userB: string;
  users: string[];
  friendName?: string;
  friendUsername?: string;
  friendAvatar?: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  type: 'dm' | 'group';
  title: string;
  createdBy: string;
  participantIds: string[];
  lastMessageText: string;
  unreadCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  kind: 'text' | 'image' | 'sticker' | 'voice';
  mediaUrl?: string;
  durationSec?: number;
  reactions?: Record<string, string[]>;
  createdAt: string;
}

export interface SocialPost {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  content: string;
  category: 'thought' | 'moment' | 'achievement' | 'photo';
  photoUrl?: string;
  visibility: 'public' | 'friends';
  likeCount: number;
  commentCount: number;
  likedByMe?: boolean;
  myReaction?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  recipientId: string;
  actorName: string;
  type: 'friend_request' | 'message' | 'game_invite' | 'social' | 'group' | 'system';
  title: string;
  body: string;
  read: boolean;
  linkPath: PageRoute;
  createdAt: string;
}

export interface BlockedUser {
  id: string;
  ownerId: string;
  blockedUid: string;
  blockedUsername: string;
  createdAt: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}
