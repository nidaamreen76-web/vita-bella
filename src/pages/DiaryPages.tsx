import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Lock,
  Mic,
  Pause,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
  Edit3,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MOODS, MOOD_MAP, STICKERS, todayKey, isSafeUrl } from '../lib/constants';
import { deletePrivateAudio, getPrivateAudio, savePrivateAudio } from '../lib/audioStore';
import type { DiaryEntry, MoodId } from '../lib/types';
import {
  EmptyState,
  inputCls,
  PageHeader,
  PinLockGate,
  PrimaryButton,
  SafeImage,
  SecondaryButton,
} from '../components/ui';

function DiaryNavTabs({ active }: { active: 'diary' | 'voice-diary' | 'diary-calendar' }) {
  const { navigate, settings, lockDiary } = useApp();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--vb-surface-muted)]">
        {(
          [
            ['diary', 'Timeline', BookOpen],
            ['voice-diary', 'Voice Diary', Mic],
            ['diary-calendar', 'Calendar', CalendarIcon],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => navigate(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              active === id
                ? 'bg-[var(--vb-surface)] text-[var(--vb-accent)] shadow-sm'
                : 'text-[var(--vb-muted)] hover:text-[var(--vb-text)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 text-xs text-[var(--vb-muted)]">
        <Lock className="w-3.5 h-3.5 text-[var(--vb-accent)]" />
        <span>Strictly private · Never visible to friends</span>
        {settings?.pinEnabled && (
          <button onClick={lockDiary} className="text-[var(--vb-accent)] font-semibold hover:underline ml-1 cursor-pointer">
            Lock now
          </button>
        )}
      </div>
    </div>
  );
}

function AudioPlayer({ entryId }: { entryId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let activeUrl: string | null = null;
    getPrivateAudio(entryId).then((blob) => {
      if (blob) {
        activeUrl = URL.createObjectURL(blob);
        setUrl(activeUrl);
      }
    });
    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [entryId]);
  if (!url) return <p className="text-xs text-[var(--vb-muted)]">Voice recording stored on this device.</p>;
  return <audio controls src={url} className="w-full h-10 mt-2" />;
}

export function DiaryPage() {
  const { data, diaryUnlocked, unlockDiary, saveDiaryEntry, deleteDiaryEntry, exportAllData } = useApp();
  const [search, setSearch] = useState('');
  const [moodFilter, setMoodFilter] = useState<string>('all');
  const [showFavsOnly, setShowFavsOnly] = useState(false);
  const [editing, setEditing] = useState<DiaryEntry | null>(null);
  const [creating, setCreating] = useState(false);

  // Editor form
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<MoodId>('calm');
  const [dateKey, setDateKey] = useState(todayKey());
  const [photoUrl, setPhotoUrl] = useState('');
  const [stickers, setStickers] = useState<string[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setMood('calm');
    setDateKey(todayKey());
    setPhotoUrl('');
    setStickers([]);
    setIsFavorite(false);
    setCreating(true);
  };

  const openEdit = (entry: DiaryEntry) => {
    setEditing(entry);
    setTitle(entry.title);
    setContent(entry.content);
    setMood(entry.mood);
    setDateKey(entry.dateKey);
    setPhotoUrl(entry.photoUrl || '');
    setStickers(entry.stickers || []);
    setIsFavorite(entry.isFavorite);
    setCreating(true);
  };

  const handleSave = async (isDraft: boolean) => {
    if (!title.trim() && !content.trim()) return;
    await saveDiaryEntry(
      {
        title: title.trim() || 'Untitled entry',
        content: content.trim(),
        mood,
        dateKey,
        isDraft,
        isFavorite,
        stickers,
        photoUrl: photoUrl.trim() || undefined,
      },
      editing?.id,
    );
    setCreating(false);
    setEditing(null);
  };

  const toggleSticker = (s: string) => {
    setStickers((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : prev.length < 10 ? [...prev, s] : prev,
    );
  };

  const entries = useMemo(() => {
    const list = data?.diaryEntries || [];
    const q = search.trim().toLowerCase();
    return list.filter((e) => {
      if (moodFilter !== 'all' && e.mood !== moodFilter) return false;
      if (showFavsOnly && !e.isFavorite) return false;
      if (q && !e.title.toLowerCase().includes(q) && !e.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data?.diaryEntries, moodFilter, search, showFavsOnly]);

  if (!diaryUnlocked) {
    return (
      <div className="space-y-5">
        <PageHeader title="My Secret Space" subtitle="Your private digital diary." />
        <PinLockGate onUnlock={unlockDiary} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Secret Space"
        subtitle="Write honestly. Only you can read, search, or edit anything stored here."
        action={
          <>
            <SecondaryButton onClick={exportAllData}>
              <Download className="w-4 h-4" />
              <span>Export</span>
            </SecondaryButton>
            <PrimaryButton onClick={openNew}>
              <Plus className="w-4 h-4" />
              <span>New Entry</span>
            </PrimaryButton>
          </>
        }
      />
      <DiaryNavTabs active="diary" />

      {creating && (
        <section className="vb-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">{editing ? 'Edit Entry' : 'New Private Entry'}</h2>
            <button
              onClick={() => setIsFavorite((f) => !f)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer ${
                isFavorite ? 'bg-[#FF8D9E]/18 text-[#C94A60] dark:text-[#FFA3B1]' : 'bg-[var(--vb-surface-muted)] text-[var(--vb-muted)]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
              <span>Favorite</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give this moment a title..."
              className={`${inputCls} sm:col-span-2`}
              maxLength={160}
            />
            <input
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className={inputCls}
            />
          </div>
          <textarea
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Let your thoughts flow freely. Nobody else can ever see this page..."
            className={`${inputCls} resize-y leading-relaxed`}
            maxLength={20000}
          />
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--vb-muted)]">Mood</p>
            <div className="flex flex-wrap gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                    mood === m.id
                      ? 'border-[var(--vb-accent)] bg-[var(--vb-accent-soft)] text-[var(--vb-accent)]'
                      : 'border-transparent bg-[var(--vb-surface-muted)] text-[var(--vb-muted)]'
                  }`}
                >
                  {m.emoji} {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--vb-muted)]">Stickers (up to 10)</p>
            <div className="flex flex-wrap gap-1.5">
              {STICKERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSticker(s)}
                  className={`w-9 h-9 rounded-lg text-base flex items-center justify-center cursor-pointer ${
                    stickers.includes(s) ? 'bg-[var(--vb-accent-soft)] ring-1 ring-[var(--vb-accent)]' : 'bg-[var(--vb-surface-muted)]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--vb-muted)] mb-1">Optional photo URL</label>
            <input
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://... (leave blank for text-only)"
              className={inputCls}
            />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setCreating(false)}>Cancel</SecondaryButton>
            <SecondaryButton onClick={() => handleSave(true)}>Save as Draft</SecondaryButton>
            <PrimaryButton onClick={() => handleSave(false)}>Save Entry</PrimaryButton>
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--vb-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your private diary..."
            className={`${inputCls} pl-10`}
          />
        </div>
        <select
          value={moodFilter}
          onChange={(e) => setMoodFilter(e.target.value)}
          className={`${inputCls} sm:w-44`}
          aria-label="Filter by mood"
        >
          <option value="all">All moods</option>
          {MOODS.map((m) => (
            <option key={m.id} value={m.id}>{m.emoji} {m.label}</option>
          ))}
        </select>
        <SecondaryButton
          onClick={() => setShowFavsOnly((v) => !v)}
          className={showFavsOnly ? 'bg-[#FF8D9E]/18 text-[#C94A60] dark:text-[#FFA3B1]' : ''}
        >
          <Heart className={`w-4 h-4 ${showFavsOnly ? 'fill-current' : ''}`} />
          <span>Favorites</span>
        </SecondaryButton>
      </div>

      {/* Entries Timeline */}
      {entries.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="No matching entries yet"
          description="Your private sanctuary is ready whenever you want to capture a thought, win, or quiet evening."
          action={<PrimaryButton onClick={openNew}>Write First Entry</PrimaryButton>}
        />
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => {
            const moodMeta = MOOD_MAP[entry.mood] || MOOD_MAP.calm;
            return (
              <article key={entry.id} className="vb-card p-5 sm:p-6 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--vb-muted)] mb-1">
                      <span className="tabular-nums">{entry.dateKey}</span>
                      <span aria-hidden="true">·</span>
                      <span>{moodMeta.emoji} {moodMeta.label}</span>
                      {entry.isDraft && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--vb-coral)] font-semibold">Draft</span>
                        </>
                      )}
                      {entry.hasAudio && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--vb-accent)] font-medium">Voice note</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold break-words">{entry.title || 'Untitled entry'}</h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => saveDiaryEntry({ ...entry, isFavorite: !entry.isFavorite }, entry.id)}
                      className={`p-2 rounded-lg hover:bg-[var(--vb-surface-muted)] cursor-pointer ${
                        entry.isFavorite ? 'text-[#FF8D9E]' : 'text-[var(--vb-muted)]'
                      }`}
                      aria-label="Toggle favorite"
                    >
                      <Heart className={`w-4 h-4 ${entry.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      onClick={() => openEdit(entry)}
                      className="p-2 rounded-lg text-[var(--vb-muted)] hover:text-[var(--vb-text)] hover:bg-[var(--vb-surface-muted)] cursor-pointer"
                      aria-label="Edit entry"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        deletePrivateAudio(entry.id);
                        deleteDiaryEntry(entry.id);
                      }}
                      className="p-2 rounded-lg text-[var(--vb-muted)] hover:text-[#D94F5C] hover:bg-[var(--vb-surface-muted)] cursor-pointer"
                      aria-label="Delete entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {entry.photoUrl && isSafeUrl(entry.photoUrl) && (
                  <SafeImage
                    src={entry.photoUrl}
                    alt={entry.title}
                    className="w-full max-h-72 object-cover rounded-2xl border border-[var(--vb-border)]"
                  />
                )}
                <p className="text-sm leading-relaxed text-[var(--vb-text)]/90 whitespace-pre-wrap break-words">
                  {entry.content}
                </p>
                {entry.hasAudio && <AudioPlayer entryId={entry.id} />}
                {entry.stickers?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {entry.stickers.map((s, i) => (
                      <span key={`${s}-${i}`} className="text-lg">{s}</span>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function VoiceDiaryPage() {
  const { data, diaryUnlocked, unlockDiary, saveDiaryEntry, toast } = useApp();
  const [status, setStatus] = useState<'idle' | 'recording' | 'paused' | 'stopped'>('idle');
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [title, setTitle] = useState('');
  const [mood, setMood] = useState<MoodId>('calm');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [bars, setBars] = useState<number[]>(() => Array(24).fill(12));

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const stopTracks = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) window.clearInterval(timerRef.current);
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
  };

  useEffect(() => () => stopTracks(), []);

  const animateBars = () => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const arr = new Uint8Array(analyser.frequencyBinCount);
    const loop = () => {
      analyser.getByteFrequencyData(arr);
      const next = Array.from({ length: 24 }, (_, i) => {
        const val = arr[Math.floor((i / 24) * arr.length)] || 0;
        return Math.max(10, Math.round((val / 255) * 100));
      });
      setBars(next);
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      recorderRef.current = mr;

      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      analyserRef.current = analyser;
      animateBars();

      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        ctx.close().catch(() => {});
      };
      mr.start();
      setSeconds(0);
      setStatus('recording');
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);

      // Optional browser speech recognition
      const SpeechRec = (window as unknown as { SpeechRecognition?: new () => { continuous: boolean; interimResults: boolean; onresult: (ev: unknown) => void; start: () => void; stop: () => void }; webkitSpeechRecognition?: new () => { continuous: boolean; interimResults: boolean; onresult: (ev: unknown) => void; start: () => void; stop: () => void } }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: new () => { continuous: boolean; interimResults: boolean; onresult: (ev: unknown) => void; start: () => void; stop: () => void } }).webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec();
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (ev: unknown) => {
          const results = (ev as { results: ArrayLike<{ 0: { transcript: string } }> }).results;
          let full = '';
          for (let i = 0; i < results.length; i++) full += results[i][0].transcript + ' ';
          setTranscript(full.trim());
        };
        rec.start();
        recognitionRef.current = rec;
      }
    } catch {
      toast('Microphone permission is needed to record voice notes.', 'error');
    }
  };

  const pauseResume = () => {
    const mr = recorderRef.current;
    if (!mr) return;
    if (status === 'recording') {
      mr.pause();
      if (timerRef.current) window.clearInterval(timerRef.current);
      setStatus('paused');
    } else if (status === 'paused') {
      mr.resume();
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
      setStatus('recording');
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    stopTracks();
    setStatus('stopped');
    setBars(Array(24).fill(14));
  };

  const saveVoiceEntry = async () => {
    if (!audioBlob && !transcript.trim()) return;
    const id = await saveDiaryEntry({
      title: title.trim() || `Voice Note · ${todayKey()}`,
      content: transcript.trim() || 'Voice recording saved privately on this device.',
      mood,
      dateKey: todayKey(),
      isDraft: false,
      isFavorite: false,
      stickers: ['🎧'],
      audioTranscript: transcript.trim(),
      audioDurationSec: seconds,
      hasAudio: Boolean(audioBlob),
    });
    if (audioBlob && id) {
      await savePrivateAudio(id, audioBlob);
    }
    setTitle('');
    setTranscript('');
    setAudioBlob(null);
    setAudioUrl(null);
    setSeconds(0);
    setStatus('idle');
  };

  if (!diaryUnlocked) {
    return (
      <div className="space-y-5">
        <PageHeader title="Voice Diary" subtitle="Private audio journal." />
        <PinLockGate onUnlock={unlockDiary} />
      </div>
    );
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const voiceEntries = (data?.diaryEntries || []).filter((e) => e.hasAudio);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Voice Diary"
        subtitle="Record thoughts out loud. Audio stays strictly private on this device; transcripts sync only to your account."
      />
      <DiaryNavTabs active="voice-diary" />

      <section className="vb-card p-6 sm:p-8 space-y-6">
        {/* Waveform */}
        <div className="h-24 rounded-2xl bg-[var(--vb-surface-muted)] flex items-center justify-center gap-1.5 px-6">
          {bars.map((h, i) => (
            <span
              key={i}
              className="w-1.5 rounded-full bg-gradient-to-t from-[#9275E8] to-[#FF8D9E] transition-all duration-75"
              style={{ height: `${Math.min(100, Math.max(10, h))}%` }}
            />
          ))}
        </div>

        <div className="text-center space-y-1">
          <p className="font-mono text-3xl font-semibold tabular-nums">{mm}:{ss}</p>
          <p className="text-xs text-[var(--vb-muted)]">
            {status === 'recording' ? 'Recording in progress...' : status === 'paused' ? 'Paused' : status === 'stopped' ? 'Ready to review and save' : 'Tap Start to record a private voice note'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {status === 'idle' || status === 'stopped' ? (
            <PrimaryButton onClick={startRecording}>
              <Mic className="w-4 h-4" />
              <span>{status === 'stopped' ? 'Record Again' : 'Start Recording'}</span>
            </PrimaryButton>
          ) : (
            <>
              <SecondaryButton onClick={pauseResume}>
                {status === 'recording' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{status === 'recording' ? 'Pause' : 'Resume'}</span>
              </SecondaryButton>
              <PrimaryButton onClick={stopRecording} className="bg-[#E06C75] hover:bg-[#CC5A63]">
                <Square className="w-4 h-4" />
                <span>Stop</span>
              </PrimaryButton>
            </>
          )}
        </div>

        {audioUrl && <audio controls src={audioUrl} className="w-full" />}

        <div className="space-y-3 pt-2 border-t border-[var(--vb-border)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title for this voice note" className={inputCls} />
            <select value={mood} onChange={(e) => setMood(e.target.value as MoodId)} className={inputCls}>
              {MOODS.map((m) => (
                <option key={m.id} value={m.id}>{m.emoji} {m.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--vb-muted)] mb-1">
              Editable transcript (speech-to-text auto-fills when supported by your browser)
            </label>
            <textarea
              rows={4}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Your spoken words appear here — or type notes freely..."
              className={inputCls}
            />
          </div>
          <div className="flex justify-end">
            <PrimaryButton onClick={saveVoiceEntry} disabled={!audioBlob && !transcript.trim()}>
              Save Private Voice Entry
            </PrimaryButton>
          </div>
        </div>
      </section>

      {voiceEntries.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold">Saved Voice Notes</h2>
          {voiceEntries.map((e) => (
            <div key={e.id} className="vb-card p-5 space-y-2">
              <div className="flex justify-between text-xs text-[var(--vb-muted)]">
                <span>{e.dateKey} · {MOOD_MAP[e.mood]?.label}</span>
                <span className="font-mono tabular-nums">{e.audioDurationSec || 0}s</span>
              </div>
              <p className="font-display font-semibold">{e.title}</p>
              <p className="text-sm text-[var(--vb-muted)]">{e.content}</p>
              <AudioPlayer entryId={e.id} />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export function DiaryCalendarPage() {
  const { data, diaryUnlocked, unlockDiary, navigate } = useApp();
  const [viewDate, setViewDate] = useState(() => new Date());
  const [selectedKey, setSelectedKey] = useState(todayKey());

  if (!diaryUnlocked) {
    return (
      <div className="space-y-5">
        <PageHeader title="Diary Calendar" subtitle="Browse entries by date." />
        <PinLockGate onUnlock={unlockDiary} />
      </div>
    );
  }

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const entriesByDate = new Map<string, DiaryEntry[]>();
  (data?.diaryEntries || []).forEach((e) => {
    const arr = entriesByDate.get(e.dateKey) || [];
    arr.push(e);
    entriesByDate.set(e.dateKey, arr);
  });

  const selectedEntries = entriesByDate.get(selectedKey) || [];

  return (
    <div className="space-y-5">
      <PageHeader title="Diary Calendar" subtitle="Look back across your quiet moments day by day." />
      <DiaryNavTabs active="diary-calendar" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 vb-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <button onClick={() => setViewDate(new Date(year, month - 1, 1))} className="p-2 rounded-xl hover:bg-[var(--vb-surface-muted)] cursor-pointer" aria-label="Previous month">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="font-display font-bold text-base">
              {viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </h2>
            <button onClick={() => setViewDate(new Date(year, month + 1, 1))} className="p-2 rounded-xl hover:bg-[var(--vb-surface-muted)] cursor-pointer" aria-label="Next month">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-[var(--vb-muted)] font-medium">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <span key={d} className="py-1">{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const dk = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const list = entriesByDate.get(dk) || [];
              const active = selectedKey === dk;
              return (
                <button
                  key={dk}
                  onClick={() => setSelectedKey(dk)}
                  className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-sm font-medium tabular-nums cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--vb-accent)] text-white'
                      : list.length > 0
                      ? 'bg-[var(--vb-accent-soft)] text-[var(--vb-text)]'
                      : 'bg-[var(--vb-surface-muted)]/60 text-[var(--vb-muted)] hover:text-[var(--vb-text)]'
                  }`}
                >
                  <span>{day}</span>
                  {list.length > 0 && (
                    <span className="text-[11px] leading-none">{MOOD_MAP[list[0].mood]?.emoji}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 vb-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base tabular-nums">{selectedKey}</h3>
            <button onClick={() => navigate('diary')} className="text-xs font-semibold text-[var(--vb-accent)] hover:underline cursor-pointer">
              Add entry
            </button>
          </div>
          {selectedEntries.length === 0 ? (
            <p className="text-sm text-[var(--vb-muted)]">No diary entries recorded on this date.</p>
          ) : (
            <div className="space-y-3">
              {selectedEntries.map((e) => (
                <div key={e.id} className="p-4 rounded-xl bg-[var(--vb-surface-muted)] space-y-1.5">
                  <p className="text-xs text-[var(--vb-muted)]">{MOOD_MAP[e.mood]?.emoji} {MOOD_MAP[e.mood]?.label}</p>
                  <p className="font-display font-semibold text-sm">{e.title}</p>
                  <p className="text-xs text-[var(--vb-muted)] leading-relaxed">{e.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
