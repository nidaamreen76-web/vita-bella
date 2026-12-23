import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Eraser,
  Gamepad2,
  RotateCcw,
  Send,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  DAILY_RIDDLES,
  DRAW_PROMPTS,
  EMOJI_PUZZLES,
  MOOD_MAP,
  PERSONALITY_QUIZ,
  TRUTH_OR_DARE,
  WORD_CHALLENGES,
  WOULD_YOU_RATHER,
} from '../lib/constants';
import { realtime } from '../lib/realtime';
import { inputCls, PageHeader, PrimaryButton, SecondaryButton } from '../components/ui';

type SoloGameId =
  | 'wyr'
  | 'tod'
  | 'emoji'
  | 'riddle'
  | 'memory'
  | 'word'
  | 'quiz'
  | 'draw'
  | 'number'
  | 'color';

const GAMES_CATALOG: { id: SoloGameId; title: string; desc: string; icon: string }[] = [
  { id: 'wyr', title: 'Would You Rather', desc: 'Pick between playful cozy dilemmas.', icon: '⚖️' },
  { id: 'tod', title: 'Truth or Dare', desc: 'Wholesome questions & tiny dares.', icon: '🎯' },
  { id: 'emoji', title: 'Emoji Guessing', desc: 'Decode the phrase from emojis.', icon: '🔍' },
  { id: 'riddle', title: 'Daily Riddles', desc: 'Gentle brain teasers with hints.', icon: '💡' },
  { id: 'memory', title: 'Memory Match', desc: 'Flip & match all pastel pairs.', icon: '🃏' },
  { id: 'word', title: 'Word Challenge', desc: 'Unscramble sweet everyday words.', icon: '🔤' },
  { id: 'quiz', title: 'Personality Quiz', desc: 'Discover your Vita Bella archetype.', icon: '🌟' },
  { id: 'draw', title: 'Drawing & Guessing', desc: 'Sketch prompts on a smooth canvas.', icon: '🎨' },
  { id: 'number', title: 'Number Guessing', desc: 'Find the secret number 1–50.', icon: '🔢' },
  { id: 'color', title: 'Relaxing Coloring', desc: 'Tap a soft mandala palette to unwind.', icon: '🖌️' },
];

function playChime(enabled: boolean, freq = 523) {
  if (!enabled) return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  } catch {
    // ignore audio block
  }
}

const MEMORY_EMOJIS = ['🪻', '🌸', '☕', '🌙', '🎧', '🌿', '🍓', '🦋'];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function GamesPage() {
  const { data, navigate } = useApp();
  const [selected, setSelected] = useState<SoloGameId | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [score, setScore] = useState(0);

  // Would You Rather
  const [wyrIdx, setWyrIdx] = useState(0);
  const [wyrPick, setWyrPick] = useState<'a' | 'b' | null>(null);

  // Truth or Dare
  const [todText, setTodText] = useState('Choose Truth or Dare to begin!');

  // Emoji
  const [emojiIdx, setEmojiIdx] = useState(0);
  const [emojiInput, setEmojiInput] = useState('');
  const [emojiFeedback, setEmojiFeedback] = useState('');

  // Riddle
  const [riddleIdx, setRiddleIdx] = useState(0);
  const [riddleInput, setRiddleInput] = useState('');
  const [riddleMsg, setRiddleMsg] = useState('');

  // Memory
  const [cards, setCards] = useState(() =>
    shuffle([...MEMORY_EMOJIS, ...MEMORY_EMOJIS]).map((symbol, idx) => ({ id: idx, symbol, flipped: false, matched: false })),
  );
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  // Word
  const [wordIdx, setWordIdx] = useState(0);
  const [wordInput, setWordInput] = useState('');
  const [wordMsg, setWordMsg] = useState('');

  // Quiz
  const [quizStep, setQuizStep] = useState(0);
  const [quizTallies, setQuizTallies] = useState<Record<string, number>>({});

  // Number Guessing
  const [secretNum, setSecretNum] = useState(() => Math.floor(Math.random() * 50) + 1);
  const [numGuess, setNumGuess] = useState('');
  const [numMsg, setNumMsg] = useState('Guess a number between 1 and 50.');

  // Drawing Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [brushColor, setBrushColor] = useState('#9275E8');
  const [drawPromptIdx, setDrawPromptIdx] = useState(0);

  // Coloring Mandala
  const [activeColor, setActiveColor] = useState('#9275E8');
  const [cellColors, setCellColors] = useState<string[]>(() => Array(25).fill('#F1EEF9'));

  const resetMemory = () => {
    setCards(shuffle([...MEMORY_EMOJIS, ...MEMORY_EMOJIS]).map((symbol, idx) => ({ id: idx, symbol, flipped: false, matched: false })));
    setFlippedIds([]);
    setMoves(0);
  };

  const handleCardFlip = (id: number) => {
    if (flippedIds.length === 2) return;
    const card = cards.find((c) => c.id === id);
    if (!card || card.flipped || card.matched) return;
    playChime(soundOn, 480);
    const nextCards = cards.map((c) => (c.id === id ? { ...c, flipped: true } : c));
    setCards(nextCards);
    const nextFlipped = [...flippedIds, id];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped.map((fid) => nextCards.find((c) => c.id === fid)!);
      if (a.symbol === b.symbol) {
        playChime(soundOn, 680);
        setScore((s) => s + 20);
        setCards((prev) => prev.map((c) => (c.id === a.id || c.id === b.id ? { ...c, matched: true } : c)));
        setFlippedIds([]);
      } else {
        window.setTimeout(() => {
          setCards((prev) => prev.map((c) => (c.id === a.id || c.id === b.id ? { ...c, flipped: false } : c)));
          setFlippedIds([]);
        }, 700);
      }
    }
  };

  const startStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    drawingRef.current = true;
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const moveStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endStroke = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const latestMood = data?.moodEntries[0]?.mood;
  const moodMeta = latestMood ? MOOD_MAP[latestMood] : null;

  const topQuizType = Object.entries(quizTallies).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Dreamer';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Play Zone"
        subtitle="Ten cozy, interactive games — plus real-time multiplayer rooms with friends."
        action={
          <>
            <span className="text-xs font-mono font-semibold text-[var(--vb-accent)] tabular-nums px-3 py-2 rounded-xl bg-[var(--vb-accent-soft)]">
              Score: {score}
            </span>
            <SecondaryButton onClick={() => setSoundOn((v) => !v)}>
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{soundOn ? 'Sound On' : 'Muted'}</span>
            </SecondaryButton>
            <PrimaryButton onClick={() => navigate('multiplayer')}>
              <Users className="w-4 h-4" />
              <span>Play With Friends</span>
            </PrimaryButton>
          </>
        }
      />

      {moodMeta && !selected && (
        <div className="vb-card p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            <span className="font-semibold">Picked for {moodMeta.emoji} {moodMeta.label}:</span>{' '}
            <span className="text-[var(--vb-muted)]">{moodMeta.recommendedGames.join(' · ')}</span>
          </p>
          <span className="text-xs text-[var(--vb-muted)]">Or pick any game below</span>
        </div>
      )}

      {!selected ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {GAMES_CATALOG.map((g) => (
            <button
              key={g.id}
              onClick={() => setSelected(g.id)}
              className="vb-card p-5 text-left space-y-2 hover:border-[var(--vb-accent)]/50 hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <span className="text-2xl">{g.icon}</span>
              <h3 className="font-display text-base font-bold">{g.title}</h3>
              <p className="text-xs text-[var(--vb-muted)] leading-relaxed">{g.desc}</p>
            </button>
          ))}
        </div>
      ) : (
        <section className="vb-card p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--vb-border)] pb-4">
            <div className="flex items-center gap-2.5">
              <Gamepad2 className="w-5 h-5 text-[var(--vb-accent)]" />
              <h2 className="font-display text-xl font-bold">
                {GAMES_CATALOG.find((g) => g.id === selected)?.title}
              </h2>
            </div>
            <SecondaryButton onClick={() => setSelected(null)}>All Games</SecondaryButton>
          </div>

          {selected === 'wyr' && (
            <div className="space-y-4">
              <p className="text-sm text-[var(--vb-muted)]">Question {wyrIdx + 1} of {WOULD_YOU_RATHER.length}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(['a', 'b'] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      setWyrPick(k);
                      setScore((s) => s + 10);
                      playChime(soundOn, k === 'a' ? 520 : 620);
                    }}
                    className={`min-h-[120px] p-6 rounded-2xl border text-left font-display text-lg font-semibold cursor-pointer transition-all ${
                      wyrPick === k
                        ? 'border-[var(--vb-accent)] bg-[var(--vb-accent-soft)]'
                        : 'border-[var(--vb-border)] bg-[var(--vb-surface-muted)] hover:border-[var(--vb-accent)]/40'
                    }`}
                  >
                    {WOULD_YOU_RATHER[wyrIdx][k]}
                  </button>
                ))}
              </div>
              <PrimaryButton onClick={() => { setWyrIdx((i) => (i + 1) % WOULD_YOU_RATHER.length); setWyrPick(null); }}>
                Next Dilemma
              </PrimaryButton>
            </div>
          )}

          {selected === 'tod' && (
            <div className="space-y-5 text-center py-4">
              <p className="font-display text-xl font-semibold max-w-xl mx-auto">{todText}</p>
              <div className="flex justify-center gap-3">
                <PrimaryButton
                  onClick={() => {
                    const list = TRUTH_OR_DARE.truth;
                    setTodText(list[Math.floor(Math.random() * list.length)]);
                    setScore((s) => s + 10);
                    playChime(soundOn, 560);
                  }}
                >
                  Truth
                </PrimaryButton>
                <SecondaryButton
                  onClick={() => {
                    const list = TRUTH_OR_DARE.dare;
                    setTodText(list[Math.floor(Math.random() * list.length)]);
                    setScore((s) => s + 15);
                    playChime(soundOn, 660);
                  }}
                >
                  Dare
                </SecondaryButton>
              </div>
            </div>
          )}

          {selected === 'emoji' && (
            <div className="space-y-4 max-w-lg mx-auto text-center">
              <p className="text-4xl py-4">{EMOJI_PUZZLES[emojiIdx].emojis}</p>
              <p className="text-xs text-[var(--vb-muted)]">Hint: {EMOJI_PUZZLES[emojiIdx].hint}</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const correct = EMOJI_PUZZLES[emojiIdx].answer.toLowerCase();
                  if (emojiInput.trim().toLowerCase() === correct) {
                    setEmojiFeedback('Spot on! +20 points');
                    setScore((s) => s + 20);
                    playChime(soundOn, 700);
                  } else {
                    setEmojiFeedback(`Close! Answer was "${correct}".`);
                  }
                }}
                className="flex gap-2"
              >
                <input value={emojiInput} onChange={(e) => setEmojiInput(e.target.value)} placeholder="Type your guess..." className={inputCls} />
                <PrimaryButton type="submit">Guess</PrimaryButton>
              </form>
              {emojiFeedback && <p className="text-sm font-medium text-[var(--vb-accent)]">{emojiFeedback}</p>}
              <SecondaryButton onClick={() => { setEmojiIdx((i) => (i + 1) % EMOJI_PUZZLES.length); setEmojiInput(''); setEmojiFeedback(''); }}>
                Next Puzzle
              </SecondaryButton>
            </div>
          )}

          {selected === 'riddle' && (
            <div className="space-y-4 max-w-lg mx-auto text-center">
              <p className="font-display text-lg font-semibold">{DAILY_RIDDLES[riddleIdx].q}</p>
              <p className="text-xs text-[var(--vb-muted)]">Hint: {DAILY_RIDDLES[riddleIdx].hint}</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ans = DAILY_RIDDLES[riddleIdx].a;
                  if (riddleInput.trim().toLowerCase().includes(ans)) {
                    setRiddleMsg('Correct! +25 points');
                    setScore((s) => s + 25);
                    playChime(soundOn, 720);
                  } else {
                    setRiddleMsg(`Not quite — the answer is "${ans}".`);
                  }
                }}
                className="flex gap-2"
              >
                <input value={riddleInput} onChange={(e) => setRiddleInput(e.target.value)} placeholder="Your answer..." className={inputCls} />
                <PrimaryButton type="submit">Check</PrimaryButton>
              </form>
              {riddleMsg && <p className="text-sm font-medium text-[var(--vb-accent)]">{riddleMsg}</p>}
              <SecondaryButton onClick={() => { setRiddleIdx((i) => (i + 1) % DAILY_RIDDLES.length); setRiddleInput(''); setRiddleMsg(''); }}>
                Next Riddle
              </SecondaryButton>
            </div>
          )}

          {selected === 'memory' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--vb-muted)] tabular-nums">Moves: {moves}</span>
                <SecondaryButton onClick={resetMemory}><RotateCcw className="w-4 h-4" /><span>Restart</span></SecondaryButton>
              </div>
              <div className="grid grid-cols-4 gap-3 max-w-sm mx-auto">
                {cards.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleCardFlip(c.id)}
                    className={`aspect-square rounded-2xl text-2xl flex items-center justify-center cursor-pointer transition-all ${
                      c.flipped || c.matched
                        ? 'bg-[var(--vb-accent-soft)] border border-[var(--vb-accent)]'
                        : 'bg-[var(--vb-surface-muted)] hover:bg-[var(--vb-accent-soft)]/50'
                    }`}
                  >
                    {c.flipped || c.matched ? c.symbol : '✦'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selected === 'word' && (
            <div className="space-y-4 max-w-lg mx-auto text-center">
              <p className="font-mono text-2xl font-bold tracking-widest py-3">{WORD_CHALLENGES[wordIdx].scrambled}</p>
              <p className="text-xs text-[var(--vb-muted)]">Hint: {WORD_CHALLENGES[wordIdx].hint}</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ans = WORD_CHALLENGES[wordIdx].answer;
                  if (wordInput.trim().toUpperCase() === ans) {
                    setWordMsg('Brilliant! +20 points');
                    setScore((s) => s + 20);
                    playChime(soundOn, 700);
                  } else {
                    setWordMsg(`Answer was ${ans}`);
                  }
                }}
                className="flex gap-2"
              >
                <input value={wordInput} onChange={(e) => setWordInput(e.target.value)} placeholder="Unscramble the word..." className={inputCls} />
                <PrimaryButton type="submit">Submit</PrimaryButton>
              </form>
              {wordMsg && <p className="text-sm font-medium text-[var(--vb-accent)]">{wordMsg}</p>}
              <SecondaryButton onClick={() => { setWordIdx((i) => (i + 1) % WORD_CHALLENGES.length); setWordInput(''); setWordMsg(''); }}>
                Next Word
              </SecondaryButton>
            </div>
          )}

          {selected === 'quiz' && (
            <div className="space-y-4 max-w-lg mx-auto text-center py-2">
              {quizStep < PERSONALITY_QUIZ.length ? (
                <>
                  <p className="text-xs text-[var(--vb-muted)]">Question {quizStep + 1} of {PERSONALITY_QUIZ.length}</p>
                  <h3 className="font-display text-lg font-bold">{PERSONALITY_QUIZ[quizStep].q}</h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {PERSONALITY_QUIZ[quizStep].options.map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => {
                          setQuizTallies((prev) => ({ ...prev, [opt.type]: (prev[opt.type] || 0) + 1 }));
                          setQuizStep((s) => s + 1);
                          playChime(soundOn, 560);
                        }}
                        className="p-3.5 rounded-xl bg-[var(--vb-surface-muted)] hover:bg-[var(--vb-accent-soft)] text-sm font-medium cursor-pointer transition-colors"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-[var(--vb-muted)]">Your Vita Bella vibe</p>
                  <h3 className="font-display text-3xl font-bold text-[var(--vb-accent)]">The {topQuizType}</h3>
                  <p className="text-sm text-[var(--vb-muted)]">
                    Warm, thoughtful, and drawn to spaces that feel genuinely yours.
                  </p>
                  <SecondaryButton onClick={() => { setQuizStep(0); setQuizTallies({}); }}>Retake Quiz</SecondaryButton>
                </div>
              )}
            </div>
          )}

          {selected === 'draw' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold">Prompt: <span className="text-[var(--vb-accent)]">{DRAW_PROMPTS[drawPromptIdx]}</span></p>
                <div className="flex items-center gap-2">
                  {['#9275E8', '#FF8D9E', '#75C9A5', '#242333', '#F4B47C'].map((c) => (
                    <button
                      key={c}
                      onClick={() => setBrushColor(c)}
                      className={`w-7 h-7 rounded-full cursor-pointer border-2 ${brushColor === c ? 'border-[var(--vb-text)] scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                      aria-label={`Select color ${c}`}
                    />
                  ))}
                  <SecondaryButton onClick={clearCanvas} className="min-h-[34px] px-3 text-xs"><Eraser className="w-3.5 h-3.5" /><span>Clear</span></SecondaryButton>
                  <SecondaryButton onClick={() => { setDrawPromptIdx((i) => (i + 1) % DRAW_PROMPTS.length); clearCanvas(); }} className="min-h-[34px] px-3 text-xs">Next</SecondaryButton>
                </div>
              </div>
              <canvas
                ref={canvasRef}
                width={680}
                height={320}
                onPointerDown={startStroke}
                onPointerMove={moveStroke}
                onPointerUp={endStroke}
                onPointerLeave={endStroke}
                className="w-full h-72 rounded-2xl bg-white border border-[var(--vb-border)] touch-none cursor-crosshair"
              />
            </div>
          )}

          {selected === 'number' && (
            <div className="space-y-4 max-w-md mx-auto text-center py-2">
              <p className="font-display text-lg font-semibold">{numMsg}</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const g = Number(numGuess);
                  if (!g || g < 1 || g > 50) return;
                  if (g === secretNum) {
                    setNumMsg(`You found ${secretNum}! +30 points`);
                    setScore((s) => s + 30);
                    playChime(soundOn, 780);
                  } else if (g < secretNum) {
                    setNumMsg('Try a little higher ↑');
                  } else {
                    setNumMsg('Try a little lower ↓');
                  }
                  setNumGuess('');
                }}
                className="flex gap-2"
              >
                <input type="number" min={1} max={50} value={numGuess} onChange={(e) => setNumGuess(e.target.value)} placeholder="1 – 50" className={inputCls} />
                <PrimaryButton type="submit">Guess</PrimaryButton>
              </form>
              <SecondaryButton onClick={() => { setSecretNum(Math.floor(Math.random() * 50) + 1); setNumMsg('New secret number ready (1–50).'); }}>
                Restart
              </SecondaryButton>
            </div>
          )}

          {selected === 'color' && (
            <div className="space-y-4 text-center">
              <p className="text-sm text-[var(--vb-muted)]">Tap a palette shade, then fill any tile to relax your mind.</p>
              <div className="flex justify-center gap-2.5 flex-wrap">
                {['#9275E8', '#B7A4F5', '#FF8D9E', '#75C9A5', '#F7C97E', '#85B8E8', '#F1EEF9'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setActiveColor(c)}
                    className={`w-9 h-9 rounded-full cursor-pointer border-2 ${activeColor === c ? 'border-[var(--vb-text)] scale-110' : 'border-[var(--vb-border)]'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="grid grid-cols-5 gap-2 max-w-xs mx-auto pt-2">
                {cellColors.map((color, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setCellColors((prev) => prev.map((v, i) => (i === idx ? activeColor : v)));
                      playChime(soundOn, 420 + (idx % 5) * 45);
                    }}
                    className="aspect-square rounded-2xl border border-[var(--vb-border)] transition-transform active:scale-95 cursor-pointer"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <SecondaryButton onClick={() => setCellColors(Array(25).fill('#F1EEF9'))}>Reset Canvas</SecondaryButton>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

interface RoomState {
  code: string;
  gameType: string;
  hostId: string;
  players: { userId: string; userName: string; score: number; answer?: string }[];
  round: number;
  maxRounds: number;
  status: 'waiting' | 'playing' | 'finished';
  promptIndex: number;
  messages: { senderName: string; text: string; ts: number }[];
}

export function MultiplayerPage() {
  const { profile, toast, navigate } = useApp();
  const [room, setRoom] = useState<RoomState | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [gameType, setGameType] = useState('would-you-rather');
  const [chatText, setChatText] = useState('');
  const [localMsg, setLocalMsg] = useState('');

  useEffect(() => {
    if (profile) realtime.identify(profile.uid, profile.displayName);
    return realtime.subscribe((ev) => {
      if (ev.type === 'room:state' && ev.room) {
        setRoom(ev.room as RoomState);
        setLocalMsg('');
      }
      if (ev.type === 'room:error' && typeof ev.message === 'string') {
        setLocalMsg(ev.message);
      }
    });
  }, [profile]);

  const createRoom = () => realtime.send({ type: 'room:create', gameType });
  const joinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    realtime.send({ type: 'room:join', code: joinCode.trim().toUpperCase() });
  };

  const currentPrompt = (() => {
    const idx = (room?.promptIndex || 0) % WOULD_YOU_RATHER.length;
    if (room?.gameType === 'truth-or-dare') return TRUTH_OR_DARE.truth[idx % TRUTH_OR_DARE.truth.length];
    if (room?.gameType === 'guess-emoji') return `${EMOJI_PUZZLES[idx % EMOJI_PUZZLES.length].emojis} — Hint: ${EMOJI_PUZZLES[idx % EMOJI_PUZZLES.length].hint}`;
    if (room?.gameType === 'who-knows-me') return 'What is your favorite cozy drink or comfort movie? Guess each other’s!';
    if (room?.gameType === 'drawing-battle') return `Sketch: ${DRAW_PROMPTS[idx % DRAW_PROMPTS.length]}`;
    return `${WOULD_YOU_RATHER[idx].a} OR ${WOULD_YOU_RATHER[idx].b}`;
  })();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Play With Friends"
        subtitle="Live WebSocket rooms — create a code and invite friends, or open a second browser tab to test together."
        action={<SecondaryButton onClick={() => navigate('games')}>Solo Play Zone</SecondaryButton>}
      />

      {!room ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="vb-card p-6 space-y-4">
            <h2 className="font-display text-lg font-bold">Create a private room</h2>
            <select value={gameType} onChange={(e) => setGameType(e.target.value)} className={inputCls}>
              <option value="would-you-rather">Multiplayer Would You Rather</option>
              <option value="who-knows-me">Who Knows Me Better?</option>
              <option value="truth-or-dare">Truth or Dare</option>
              <option value="drawing-battle">Drawing Battle</option>
              <option value="guess-emoji">Guess My Emoji</option>
            </select>
            <PrimaryButton onClick={createRoom} className="w-full">Create Room</PrimaryButton>
          </div>
          <form onSubmit={joinRoom} className="vb-card p-6 space-y-4">
            <h2 className="font-display text-lg font-bold">Join with room code</h2>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter 6-letter code"
              className={`${inputCls} font-mono tracking-widest uppercase`}
              maxLength={12}
            />
            {localMsg && <p className="text-xs text-[#D94F5C]">{localMsg}</p>}
            <SecondaryButton type="submit" className="w-full">Join Room</SecondaryButton>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 vb-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--vb-border)] pb-4">
              <div>
                <p className="text-xs text-[var(--vb-muted)]">Room Code · Round {room.round}/{room.maxRounds}</p>
                <div className="flex items-center gap-2">
                  <h2 className="font-mono text-2xl font-bold tracking-wider">{room.code}</h2>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(room.code);
                      toast('Room code copied!', 'success');
                    }}
                    className="p-2 rounded-lg hover:bg-[var(--vb-surface-muted)] cursor-pointer"
                    aria-label="Copy room code"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex gap-2">
                {room.status === 'waiting' && (
                  <PrimaryButton onClick={() => realtime.send({ type: 'room:start' })}>Start Game</PrimaryButton>
                )}
                {room.status === 'playing' && (
                  <SecondaryButton onClick={() => realtime.send({ type: 'room:next' })}>Next Round</SecondaryButton>
                )}
                {room.status === 'finished' && (
                  <PrimaryButton onClick={() => realtime.send({ type: 'room:rematch' })}>Rematch</PrimaryButton>
                )}
                <SecondaryButton onClick={() => setRoom(null)}>Leave</SecondaryButton>
              </div>
            </div>

            {room.status === 'waiting' ? (
              <div className="py-8 text-center space-y-2">
                <p className="font-display text-lg font-semibold">Waiting for friends to join {room.code}...</p>
                <p className="text-sm text-[var(--vb-muted)]">Share the code above, or click Start Game to play immediately.</p>
              </div>
            ) : room.status === 'finished' ? (
              <div className="py-8 text-center space-y-3">
                <p className="font-display text-2xl font-bold text-[var(--vb-accent)]">Game Complete!</p>
                <p className="text-sm text-[var(--vb-muted)]">Check the live leaderboard on the right and click Rematch to play again.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="font-display text-xl font-semibold text-balance">{currentPrompt}</p>
                <div className="flex flex-wrap gap-2">
                  <PrimaryButton onClick={() => realtime.send({ type: 'room:answer', answer: 'Option A' })}>Pick A (+10)</PrimaryButton>
                  <SecondaryButton onClick={() => realtime.send({ type: 'room:answer', answer: 'Option B' })}>Pick B (+10)</SecondaryButton>
                  <SecondaryButton onClick={() => realtime.send({ type: 'room:answer', answer: 'Completed!' })}>Done / Laugh (+10)</SecondaryButton>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[var(--vb-border)]">
              <p className="text-xs font-semibold text-[var(--vb-muted)] mb-2">Players ({room.players.length})</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {room.players.map((p) => (
                  <div key={p.userId} className="p-3 rounded-xl bg-[var(--vb-surface-muted)] flex items-center justify-between text-sm">
                    <span className="font-medium truncate">{p.userName} {p.answer ? `· ${p.answer}` : ''}</span>
                    <span className="font-mono font-bold text-[var(--vb-accent)] tabular-nums">{p.score} pts</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 vb-card p-4 flex flex-col h-[420px]">
            <h3 className="font-display font-bold text-sm pb-3 border-b border-[var(--vb-border)]">Room Chat</h3>
            <div className="flex-1 overflow-y-auto py-3 space-y-2 text-xs">
              {room.messages.map((m, i) => (
                <div key={i} className="bg-[var(--vb-surface-muted)] rounded-xl px-3 py-2">
                  <span className="font-semibold">{m.senderName}: </span>
                  <span className="text-[var(--vb-muted)]">{m.text}</span>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                realtime.send({ type: 'room:chat', text: chatText });
                setChatText('');
              }}
              className="flex gap-2 pt-2 border-t border-[var(--vb-border)]"
            >
              <input value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder="Say hi..." className={`${inputCls} py-2 text-xs`} />
              <PrimaryButton type="submit" className="px-3 min-h-[38px]"><Send className="w-3.5 h-3.5" /></PrimaryButton>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
