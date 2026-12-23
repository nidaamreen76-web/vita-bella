import React, { useEffect, useRef, useState } from 'react';
import { Mic, Send, Sparkles, Trash2, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AI_MODES } from '../lib/constants';
import type { AiMode } from '../lib/types';
import { inputCls, PageHeader, PrimaryButton, SecondaryButton } from '../components/ui';

export function VitaAiPage() {
  const {
    data,
    settings,
    updateSettings,
    sendAiMessage,
    clearAiHistory,
    addAiMemory,
    deleteAiMemory,
    toast,
  } = useApp();

  const [mode, setMode] = useState<AiMode>('bestie');
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [ttsOn, setTtsOn] = useState(false);
  const [listening, setListening] = useState(false);
  const [newMemory, setNewMemory] = useState('');
  const [showMemories, setShowMemories] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [data?.aiMessages.length, loading]);

  const speak = (text: string) => {
    if (!ttsOn || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.0;
    window.speechSynthesis.speak(u);
  };

  const handleSend = async (customText?: string) => {
    const text = (customText ?? draft).trim();
    if (!text || loading) return;
    setDraft('');
    setErrorMsg('');
    setLoading(true);
    const res = await sendAiMessage(text, mode);
    setLoading(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not reach VITA AI right now.');
    } else if (res.reply) {
      speak(res.reply);
    }
  };

  const toggleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (ev: unknown) => void; onend: () => void; start: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: (ev: unknown) => void; onend: () => void; start: () => void } }).webkitSpeechRecognition;
    if (!SpeechRec) {
      toast('Voice input is not supported in this browser.', 'error');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    setListening(true);
    rec.onresult = (ev: unknown) => {
      const results = (ev as { results: ArrayLike<{ 0: { transcript: string } }> }).results;
      const phrase = results[0]?.[0]?.transcript || '';
      if (phrase) setDraft((d) => (d ? `${d} ${phrase}` : phrase));
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const activeModeMeta = AI_MODES.find((m) => m.id === mode) || AI_MODES[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="VITA AI"
        subtitle="Your friendly AI companion — clearly an AI, never pretending to be human, here to listen, brainstorm, study, or share a laugh."
        action={
          <>
            <SecondaryButton onClick={() => setTtsOn((v) => !v)}>
              {ttsOn ? <Volume2 className="w-4 h-4 text-[var(--vb-accent)]" /> : <VolumeX className="w-4 h-4" />}
              <span>{ttsOn ? 'Voice On' : 'Voice Off'}</span>
            </SecondaryButton>
            <SecondaryButton onClick={() => setShowMemories((v) => !v)}>
              <span>Memories ({data?.aiMemories.length || 0})</span>
            </SecondaryButton>
            <SecondaryButton onClick={clearAiHistory}>
              <Trash2 className="w-4 h-4" />
              <span>Clear</span>
            </SecondaryButton>
          </>
        }
      />

      {/* Mode Selector */}
      <div className="flex flex-wrap gap-2">
        {AI_MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === m.id
                ? 'bg-[var(--vb-accent)] text-white'
                : 'bg-[var(--vb-surface)] border border-[var(--vb-border)] text-[var(--vb-muted)] hover:text-[var(--vb-text)]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {showMemories && (
        <section className="vb-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold">User-controlled AI memories</h2>
              <p className="text-xs text-[var(--vb-muted)]">
                VITA AI only references facts you explicitly enable and save here.
              </p>
            </div>
            <button
              onClick={() => updateSettings({ aiMemoryEnabled: !settings?.aiMemoryEnabled })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                settings?.aiMemoryEnabled ? 'bg-[#75C9A5]/20 text-[#1F7050] dark:text-[#89DFB8]' : 'bg-[var(--vb-surface-muted)] text-[var(--vb-muted)]'
              }`}
            >
              {settings?.aiMemoryEnabled ? 'Memory Enabled' : 'Memory Paused'}
            </button>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newMemory.trim()) return;
              await addAiMemory(newMemory);
              setNewMemory('');
            }}
            className="flex gap-2"
          >
            <input
              value={newMemory}
              onChange={(e) => setNewMemory(e.target.value)}
              placeholder="Example: My favorite study snack is iced matcha"
              className={inputCls}
              maxLength={400}
            />
            <PrimaryButton type="submit">Save</PrimaryButton>
          </form>
          {data && data.aiMemories.length > 0 ? (
            <div className="divide-y divide-[var(--vb-border)]">
              {data.aiMemories.map((mem) => (
                <div key={mem.id} className="py-2 flex items-center justify-between gap-3 text-sm">
                  <span>{mem.fact}</span>
                  <button
                    onClick={() => deleteAiMemory(mem.id)}
                    className="text-xs text-[#D94F5C] hover:underline cursor-pointer shrink-0"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--vb-muted)]">No saved memories yet.</p>
          )}
        </section>
      )}

      {/* Chat Panel */}
      <div className="vb-card flex flex-col h-[58vh] min-h-[420px] max-h-[680px] overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--vb-border)] flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 font-semibold">
            <Sparkles className="w-4 h-4 text-[var(--vb-accent)]" />
            <span>{activeModeMeta.label} · {activeModeMeta.desc}</span>
          </span>
          <span className="text-[var(--vb-muted)]">AI companion</span>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {(data?.aiMessages || []).map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] sm:max-w-[70%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                  msg.role === 'user'
                    ? 'bg-[var(--vb-accent)] text-white rounded-br-md'
                    : 'bg-[var(--vb-surface-muted)] text-[var(--vb-text)] rounded-bl-md'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-[var(--vb-surface-muted)] px-4 py-3 rounded-2xl rounded-bl-md flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[var(--vb-accent)] animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-[var(--vb-accent)] animate-bounce [animation-delay:120ms]" />
                <span className="w-2 h-2 rounded-full bg-[var(--vb-accent)] animate-bounce [animation-delay:240ms]" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {errorMsg && (
          <div className="px-5 py-2.5 bg-[#E06C75]/10 text-xs text-[#C13C49] dark:text-[#FFA3AC] border-t border-[#E06C75]/20">
            {errorMsg}
          </div>
        )}

        {/* Suggested prompts */}
        <div className="px-4 py-2 border-t border-[var(--vb-border)] flex gap-2 overflow-x-auto">
          {activeModeMeta.starter.map((s) => (
            <button
              key={s}
              onClick={() => handleSend(s)}
              className="px-3 py-1.5 rounded-lg bg-[var(--vb-surface-muted)] hover:bg-[var(--vb-accent-soft)] text-xs text-[var(--vb-muted)] hover:text-[var(--vb-text)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 sm:p-4 border-t border-[var(--vb-border)] flex items-center gap-2"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
              listening ? 'bg-[#FF8D9E] text-white' : 'bg-[var(--vb-surface-muted)] text-[var(--vb-muted)] hover:text-[var(--vb-text)]'
            }`}
            aria-label="Speak message"
          >
            <Mic className="w-4 h-4" />
          </button>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Ask VITA AI in ${activeModeMeta.label}...`}
            className={`${inputCls} flex-1`}
          />
          <PrimaryButton type="submit" disabled={!draft.trim() || loading} className="px-4">
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </PrimaryButton>
        </form>
      </div>
    </div>
  );
}
