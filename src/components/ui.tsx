import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { AVATAR_PRESETS, isSafeUrl } from '../lib/constants';
import type { ToastItem } from '../lib/types';

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'VITA BELLA',
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed || !isSafeUrl(src)) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#9275E8]/20 via-[#B7A4F5]/15 to-[#FF8D9E]/20 text-[var(--vb-muted)] text-xs font-medium select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="px-3 text-center">{fallbackLabel}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function Avatar({
  avatarId = 'lavender',
  photoUrl,
  name,
  size = 'md',
}: {
  avatarId?: string;
  photoUrl?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}) {
  const preset = AVATAR_PRESETS.find((a) => a.id === avatarId) || AVATAR_PRESETS[0];
  const dims = {
    xs: 'w-7 h-7 text-xs',
    sm: 'w-9 h-9 text-sm',
    md: 'w-11 h-11 text-base',
    lg: 'w-14 h-14 text-xl',
    xl: 'w-20 h-20 text-3xl',
  }[size];

  if (photoUrl && isSafeUrl(photoUrl)) {
    return (
      <SafeImage
        src={photoUrl}
        alt={name}
        className={`${dims} rounded-full object-cover shrink-0 border border-[var(--vb-border)]`}
        fallbackLabel={name.slice(0, 1).toUpperCase()}
      />
    );
  }

  return (
    <div
      className={`${dims} rounded-full bg-gradient-to-br ${preset.bg} flex items-center justify-center shrink-0 select-none border border-white/40 dark:border-white/10`}
      aria-label={name}
    >
      <span aria-hidden="true">{preset.emoji}</span>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2">
      <div className="min-w-0">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--vb-text)] text-balance">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-[var(--vb-muted)] max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0 flex-wrap">{action}</div>}
    </div>
  );
}

export function PrimaryButton({
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-xl text-sm font-semibold text-white bg-[var(--vb-accent)] hover:bg-[var(--vb-accent-strong)] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--vb-accent)] focus-visible:ring-offset-2 ${className}`}
    />
  );
}

export function SecondaryButton({
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium text-[var(--vb-text)] bg-[var(--vb-surface-muted)] hover:bg-[var(--vb-accent-soft)] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--vb-accent)] ${className}`}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="vb-card p-8 sm:p-10 text-center flex flex-col items-center gap-3">
      {icon && (
        <div className="w-12 h-12 rounded-2xl bg-[var(--vb-accent-soft)] text-[var(--vb-accent)] flex items-center justify-center mb-1">
          {icon}
        </div>
      )}
      <h3 className="font-display text-lg font-semibold text-[var(--vb-text)]">{title}</h3>
      <p className="text-sm text-[var(--vb-muted)] max-w-md leading-relaxed">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ToastHost({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto vb-glass border rounded-2xl px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-sm font-medium transition-all ${
            t.tone === 'error'
              ? 'border-[#E06C75]/40 text-[#B83B47] dark:text-[#FF9DA6]'
              : t.tone === 'success'
              ? 'border-[#75C9A5]/45 text-[#227656] dark:text-[#89DFB8]'
              : 'text-[var(--vb-text)]'
          }`}
        >
          <span className="min-w-0 break-words">{t.message}</span>
          <button
            onClick={() => onDismiss(t.id)}
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function PinLockGate({
  onUnlock,
}: {
  onUnlock: (pin: string) => Promise<boolean>;
}) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onUnlock(pin);
    if (!ok) {
      setError('Incorrect PIN. Please try again.');
      setPin('');
    } else {
      setError('');
    }
  };

  return (
    <div className="vb-card max-w-md mx-auto my-8 p-8 text-center space-y-5">
      <div className="w-12 h-12 rounded-2xl bg-[var(--vb-accent-soft)] text-[var(--vb-accent)] flex items-center justify-center mx-auto">
        <Lock className="w-6 h-6" />
      </div>
      <div>
        <h2 className="font-display text-xl font-bold">Private Diary Locked</h2>
        <p className="text-sm text-[var(--vb-muted)] mt-1">
          Enter your personal PIN to open your private sanctuary.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="password"
          inputMode="numeric"
          maxLength={8}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          placeholder="Enter PIN"
          aria-label="Diary PIN"
          className="w-full text-center tracking-[0.4em] text-lg font-mono px-4 py-3 rounded-xl bg-[var(--vb-surface-muted)] border border-[var(--vb-border)] focus:outline-none focus:ring-2 focus:ring-[var(--vb-accent)]"
          autoFocus
        />
        {error && <p className="text-xs text-[#D94F5C] dark:text-[#FF9DA6]">{error}</p>}
        <PrimaryButton type="submit" className="w-full" disabled={pin.length < 4}>
          Unlock Diary
        </PrimaryButton>
      </form>
    </div>
  );
}

export const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--vb-surface-muted)] text-[var(--vb-text)] border border-[var(--vb-border)] placeholder:text-[var(--vb-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--vb-accent)] transition-shadow';
