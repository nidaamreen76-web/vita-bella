import type { AiMode, MoodId } from './types';

export const ASSETS = {
  hero: '/src/assets/images/hero_vita_bella_1797847160272.jpg',
  pet: '/src/assets/images/pet_luna_companion_1797847158775.jpg',
  garden: '/src/assets/images/garden_sanctuary_1797847160513.jpg',
  diary: '/src/assets/images/diary_sanctuary_1797847161722.jpg',
  jar: '/src/assets/images/happiness_jar_art_1797847159515.jpg',
} as const;

export const MOODS: {
  id: MoodId;
  label: string;
  emoji: string;
  color: string;
  score: number;
  suggestion: string;
  recommendedGames: string[];
}[] = [
  { id: 'happy', label: 'Happy', emoji: '😊', color: '#75C9A5', score: 5, suggestion: 'Celebrate the bright energy with a playful quiz or share a little moment.', recommendedGames: ['Emoji Guessing', 'Personality Quiz'] },
  { id: 'excited', label: 'Excited', emoji: '🤩', color: '#9275E8', score: 5, suggestion: 'Channel that spark into a creative goal or a fast Word Challenge.', recommendedGames: ['Word Challenge', 'Drawing & Guessing'] },
  { id: 'grateful', label: 'Grateful', emoji: '🥰', color: '#FF8D9E', score: 5, suggestion: 'Drop a note into your Happiness Jar to revisit on a rainy day.', recommendedGames: ['Personality Quiz', 'Memory Match'] },
  { id: 'calm', label: 'Calm', emoji: '😌', color: '#6FB9CE', score: 4, suggestion: 'A lovely moment for a quiet diary entry or watering your garden.', recommendedGames: ['Coloring Canvas', 'Memory Match'] },
  { id: 'bored', label: 'Bored', emoji: '😐', color: '#A9A5C0', score: 3, suggestion: 'Shake things up with a riddle, Would You Rather, or multiplayer room.', recommendedGames: ['Daily Riddles', 'Would You Rather'] },
  { id: 'confused', label: 'Confused', emoji: '🤔', color: '#B7A4F5', score: 3, suggestion: 'Talk it out gently with VITA AI in Advice Mode or jot down thoughts.', recommendedGames: ['Daily Riddles', 'Number Guessing'] },
  { id: 'tired', label: 'Tired', emoji: '😴', color: '#858397', score: 2, suggestion: 'Keep things gentle today. Try a slow coloring session or rest with your pet.', recommendedGames: ['Coloring Canvas', 'Memory Match'] },
  { id: 'anxious', label: 'Anxious', emoji: '😰', color: '#E8A86C', score: 2, suggestion: 'Take three slow breaths with our calming coloring board or Comfort Mode.', recommendedGames: ['Coloring Canvas', 'Breathing & Comfort'] },
  { id: 'sad', label: 'Sad', emoji: '😔', color: '#7A8CC2', score: 1, suggestion: 'Be kind to yourself. Open a random note from your Happiness Jar or visit your pet.', recommendedGames: ['Coloring Canvas', 'Comfort Cards'] },
  { id: 'angry', label: 'Angry', emoji: '😤', color: '#E06C75', score: 1, suggestion: 'Vent safely in your private diary—nobody else can ever read it.', recommendedGames: ['Coloring Canvas', 'Word Challenge'] },
];

export const MOOD_MAP = Object.fromEntries(MOODS.map((m) => [m.id, m])) as Record<MoodId, (typeof MOODS)[number]>;

export const AI_MODES: { id: AiMode; label: string; desc: string; starter: string[] }[] = [
  {
    id: 'bestie',
    label: 'Bestie Mode',
    desc: 'Warm, casual & fun everyday chat',
    starter: ['Tell me about the best tiny moment of your day!', 'Help me plan a cozy weekend afternoon', 'Give me a sweet pep talk for tomorrow'],
  },
  {
    id: 'comfort',
    label: 'Comfort Mode',
    desc: 'Gentle, calm & reassuring support',
    starter: ['I feel a little overwhelmed right now', 'Can we do a calm 1-minute grounding check-in?', 'Remind me of something gentle I need to hear'],
  },
  {
    id: 'study',
    label: 'Study Mode',
    desc: 'Focused help for learning & planning',
    starter: ['Help me break a big project into 3 easy steps', 'Quiz me on basic psychology terms', 'How can I stay focused for 25 minutes?'],
  },
  {
    id: 'funny',
    label: 'Funny Mode',
    desc: 'Jokes, wordplay & mini banter',
    starter: ['Tell me a genuinely clever clean joke', 'Start a silly rapid-fire debate with me', 'Give me a dramatic movie trailer voiceover for making tea'],
  },
  {
    id: 'advice',
    label: 'Advice Mode',
    desc: 'Thoughtful perspectives & next steps',
    starter: ['How do I reconnect with a friend I drifted from?', 'Help me say no politely without feeling guilty', 'How should I decide between two good options?'],
  },
];

export const AVATAR_PRESETS = [
  { id: 'lavender', label: 'Lavender Dusk', bg: 'from-[#9275E8] to-[#C8BAFA]', emoji: '🌙' },
  { id: 'coral', label: 'Coral Bloom', bg: 'from-[#FF8D9E] to-[#FFC1CB]', emoji: '🌸' },
  { id: 'mint', label: 'Mint Breeze', bg: 'from-[#75C9A5] to-[#B6E8D2]', emoji: '🌿' },
  { id: 'amber', label: 'Golden Hour', bg: 'from-[#F4B47C] to-[#FBE0BE]', emoji: '☀️' },
  { id: 'sky', label: 'Morning Sky', bg: 'from-[#78B6E8] to-[#BCE0FA]', emoji: '☁️' },
  { id: 'berry', label: 'Plum Berry', bg: 'from-[#B572E6] to-[#E3C1FA]', emoji: '🦋' },
];

export const STICKERS = ['🌸', '✨', '💜', '☕', '🎧', '📖', '🌙', '🌿', '🍓', '💌', '🎀', '⭐', '🧸', '🌈', '🍵', '🕯️'];

export const DAILY_AFFIRMATIONS = [
  'You are allowed to grow slowly and still be proud of where you stand.',
  'Small quiet joys count just as much as big milestones.',
  'Your pace is valid. Rest is part of building something lovely.',
  'The people who truly get you appreciate the real, unhurried you.',
  'One honest page a day clears more space than worrying all night.',
];

export const DAILY_QUESTIONS = [
  'What small sound, smell, or scene made today feel slightly softer?',
  'If you could send a two-sentence note to yourself one year ago, what would it say?',
  'Who is someone whose laugh instantly improves your week?',
  'What is one thing you are looking forward to this month—no matter how tiny?',
  'What habit made you feel most like yourself recently?',
];

export const WOULD_YOU_RATHER = [
  { a: 'Live in a cozy treehouse library', b: 'Live in a sunlit seaside cottage' },
  { a: 'Only listen to acoustic mornings', b: 'Only listen to late-night lo-fi beats' },
  { a: 'Always know the perfect song for any mood', b: 'Always take the best candid photo' },
  { a: 'Have a garden that blooms year-round', b: 'Have a kitchen that bakes fresh bread automatically' },
  { a: 'Travel back to relive one favorite day', b: 'Peek ahead at one happy day next year' },
  { a: 'Speak every language fluently', b: 'Play every musical instrument beautifully' },
];

export const TRUTH_OR_DARE = {
  truth: [
    'What is the most wholesome memory still living rent-free in your head?',
    'What song do you secretly replay ten times in a row?',
    'What is one small goal you feel shy to say out loud?',
    'Who made you laugh hardest this past month?',
    'What is your ultimate comfort snack at midnight?',
  ],
  dare: [
    'Send a genuine one-line compliment to a friend right now.',
    'Write three things you like about yourself in your diary or Happiness Jar.',
    'Take five slow shoulder rolls and drink a full glass of water.',
    'Doodle a tiny smiling cloud in the Drawing game.',
    'Speak your next sentence like a cozy documentary narrator.',
  ],
};

export const EMOJI_PUZZLES = [
  { emojis: '☕ + 📖 + 🌧️', answer: 'cozy reading day', hint: 'Perfect rainy afternoon vibe' },
  { emojis: '🌙 + 🎧 + ✨', answer: 'late night music', hint: 'Headphones on after sunset' },
  { emojis: '🌸 + 🧺 + ☀️', answer: 'spring picnic', hint: 'Blanket in the park' },
  { emojis: '✈️ + 📸 + 🗺️', answer: 'travel adventure', hint: 'Exploring somewhere new' },
  { emojis: '🎂 + 🎈 + 🎁', answer: 'birthday party', hint: 'Make a wish!' },
  { emojis: '🌱 + 💧 + 🌻', answer: 'gardening', hint: 'Helping flowers bloom' },
];

export const DAILY_RIDDLES = [
  { q: 'I have pages but no trees, secrets but no voice. What am I?', a: 'diary', hint: 'You can write in one right here!' },
  { q: 'The more you share me with friends, the bigger I feel—yet I weigh nothing. What am I?', a: 'happiness', hint: 'We keep notes of this in a jar.' },
  { q: 'I travel around the world while staying in a single corner. What am I?', a: 'stamp', hint: 'Found on letters and postcards.' },
  { q: 'What has keys that open no locks?', a: 'piano', hint: 'Makes lovely music.' },
  { q: 'What gets wetter the more it dries?', a: 'towel', hint: 'Found in the bathroom.' },
];

export const WORD_CHALLENGES = [
  { scrambled: 'R E D L A N V E', answer: 'LAVENDER', hint: 'Vita Bella signature flower & hue' },
  { scrambled: 'L A N U O R J', answer: 'JOURNAL', hint: 'A quiet space for your thoughts' },
  { scrambled: 'D E N S F R I', answer: 'FRIENDS', hint: 'The people in your circle' },
  { scrambled: 'L O S B O M', answer: 'BLOSSOM', hint: 'What flowers do in the garden' },
  { scrambled: 'M O R E M Y', answer: 'MEMORY', hint: 'Something sweet to keep forever' },
];

export const PERSONALITY_QUIZ = [
  {
    q: 'Your ideal Sunday morning starts with:',
    options: [
      { label: 'Sunlight, tea, and journaling', type: 'Dreamer' },
      { label: 'Texting friends to plan brunch', type: 'Connector' },
      { label: 'Rearranging playlists or sketching', type: 'Creator' },
      { label: 'Cozy walk with headphones on', type: 'Wanderer' },
    ],
  },
  {
    q: 'When you feel stuck, what helps first?',
    options: [
      { label: 'Writing out my messy thoughts', type: 'Dreamer' },
      { label: 'Calling someone I trust', type: 'Connector' },
      { label: 'Making something with my hands', type: 'Creator' },
      { label: 'Stepping outside for fresh air', type: 'Wanderer' },
    ],
  },
  {
    q: 'Pick a tiny keepsake:',
    options: [
      { label: 'A pressed violet flower', type: 'Dreamer' },
      { label: 'A group polaroid strip', type: 'Connector' },
      { label: 'A brass fountain pen', type: 'Creator' },
      { label: 'A train ticket stub', type: 'Wanderer' },
    ],
  },
];

export const DRAW_PROMPTS = ['Lavender sprig', 'Cozy teacup', 'Smiling cloud', 'Paper airplane', 'Moon & stars', 'Sunflower'];

export const PET_SPECIES = [
  { id: 'fennec', label: 'Luna Fox', unlockLevel: 1, emoji: '🦊' },
  { id: 'bunny', label: 'Cloud Bunny', unlockLevel: 1, emoji: '🐰' },
  { id: 'cat', label: 'Mochi Cat', unlockLevel: 2, emoji: '🐱' },
  { id: 'shiba', label: 'Honey Pup', unlockLevel: 3, emoji: '🐶' },
  { id: 'owl', label: 'Starry Owl', unlockLevel: 4, emoji: '🦉' },
] as const;

export const PET_ACCESSORIES = [
  { id: 'mint-scarf', label: 'Mint Scarf', cost: 0 },
  { id: 'lavender-bow', label: 'Lavender Bow', cost: 20 },
  { id: 'tiny-beret', label: 'Cozy Beret', cost: 40 },
  { id: 'flower-crown', label: 'Flower Crown', cost: 60 },
  { id: 'round-glasses', label: 'Round Glasses', cost: 80 },
] as const;

export const GARDEN_PLANTS = [
  { id: 'lavender', label: 'Lavender', emoji: '🪻', color: '#9275E8' },
  { id: 'cosmos', label: 'Coral Cosmos', emoji: '🌸', color: '#FF8D9E' },
  { id: 'mint', label: 'Sweet Mint', emoji: '🌿', color: '#75C9A5' },
  { id: 'sunflower', label: 'Sunflower', emoji: '🌻', color: '#E8B84B' },
  { id: 'tulip', label: 'Pink Tulip', emoji: '🌷', color: '#EC83A2' },
  { id: 'lily', label: 'Soft Lily', emoji: '🤍', color: '#B7A4F5' },
] as const;

export function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatRelativeTime(iso: string): string {
  const d = new Date(iso);
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return formatShortDate(iso);
}

export function isSafeUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  if (url.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function hashPin(pin: string): Promise<string> {
  const enc = new TextEncoder();
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(`vitabella-pin-v1:${pin}`));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
