import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AVATAR_PRESETS } from '../lib/constants';
import { inputCls, PrimaryButton, SecondaryButton } from '../components/ui';

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const { navigate } = useApp();
  return (
    <div className="min-h-screen vb-subtle-bg flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        <button
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--vb-muted)] hover:text-[var(--vb-text)] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Vita Bella</span>
        </button>
        <div className="vb-card p-6 sm:p-8 space-y-6">
          <div>
            <p className="font-display text-sm font-bold text-[var(--vb-accent)] mb-2">VITA BELLA</p>
            <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
            <p className="text-sm text-[var(--vb-muted)] mt-1">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { navigate, loginWithGoogle, loginWithEmail, enterDemoMode } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await loginWithEmail(email, password);
    setBusy(false);
    if (!res.ok) setError(res.error || 'Could not sign in.');
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to open your private sanctuary and circle.">
      <div className="space-y-3">
        <PrimaryButton onClick={loginWithGoogle} className="w-full">
          Continue with Google
        </PrimaryButton>
        <SecondaryButton onClick={enterDemoMode} className="w-full">
          Try Local Demo Mode
        </SecondaryButton>
        <p className="text-[11px] text-center text-[var(--vb-muted)]">
          Demo mode saves strictly in this browser — not cloud-synced.
        </p>
      </div>

      <div className="flex items-center gap-3 text-xs text-[var(--vb-muted)]">
        <span className="h-px flex-1 bg-[var(--vb-border)]" />
        <span>or use email</span>
        <span className="h-px flex-1 bg-[var(--vb-border)]" />
      </div>

      <form onSubmit={onSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-medium mb-1">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@example.com" />
        </div>
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-medium">Password</label>
            <button type="button" onClick={() => navigate('forgot')} className="text-xs text-[var(--vb-accent)] hover:underline cursor-pointer">
              Forgot password?
            </button>
          </div>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} placeholder="Your password" />
        </div>
        {error && <p className="text-xs text-[#C94350] dark:text-[#FFA3AC] leading-relaxed">{error}</p>}
        <SecondaryButton type="submit" disabled={busy} className="w-full">
          {busy ? 'Signing in...' : 'Sign In with Email'}
        </SecondaryButton>
      </form>

      <p className="text-xs text-center text-[var(--vb-muted)]">
        New to Vita Bella?{' '}
        <button onClick={() => navigate('signup')} className="text-[var(--vb-accent)] font-semibold hover:underline cursor-pointer">
          Create an account
        </button>
      </p>
    </AuthShell>
  );
}

export function SignupPage() {
  const { navigate, loginWithGoogle, signupWithEmail, enterDemoMode } = useApp();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setBusy(true);
    const res = await signupWithEmail(email, password, displayName, username);
    setBusy(false);
    if (!res.ok) setError(res.error || 'Could not create account.');
  };

  return (
    <AuthShell title="Create your universe" subtitle="Start your private diary, moods, and circle.">
      <div className="space-y-3">
        <PrimaryButton onClick={loginWithGoogle} className="w-full">
          Sign Up with Google
        </PrimaryButton>
        <SecondaryButton onClick={enterDemoMode} className="w-full">
          Explore Local Demo Mode
        </SecondaryButton>
      </div>

      <div className="flex items-center gap-3 text-xs text-[var(--vb-muted)]">
        <span className="h-px flex-1 bg-[var(--vb-border)]" />
        <span>or register with email</span>
        <span className="h-px flex-1 bg-[var(--vb-border)]" />
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Display name</label>
            <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputCls} placeholder="Maya Lin" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Username</label>
            <input required value={username} onChange={(e) => setUsername(e.target.value)} className={inputCls} placeholder="mayabells" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@example.com" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Password</label>
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} placeholder="At least 6 characters" />
        </div>
        {error && <p className="text-xs text-[#C94350] dark:text-[#FFA3AC] leading-relaxed">{error}</p>}
        <SecondaryButton type="submit" disabled={busy} className="w-full">
          {busy ? 'Creating account...' : 'Create Email Account'}
        </SecondaryButton>
      </form>

      <p className="text-xs text-center text-[var(--vb-muted)]">
        Already have an account?{' '}
        <button onClick={() => navigate('login')} className="text-[var(--vb-accent)] font-semibold hover:underline cursor-pointer">
          Log in
        </button>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { navigate, resetPassword } = useApp();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await resetPassword(email);
    if (res.ok) setSent(true);
    else setError(res.error || 'Could not send reset link.');
  };

  return (
    <AuthShell title="Reset password" subtitle="We will send a password reset link to your email.">
      {sent ? (
        <div className="space-y-4 text-center py-2">
          <CheckCircle2 className="w-10 h-10 text-[#75C9A5] mx-auto" />
          <p className="text-sm text-[var(--vb-muted)]">Check your inbox for the reset link.</p>
          <PrimaryButton onClick={() => navigate('login')} className="w-full">Back to Login</PrimaryButton>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Email address</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@example.com" />
          </div>
          {error && <p className="text-xs text-[#C94350] dark:text-[#FFA3AC]">{error}</p>}
          <PrimaryButton type="submit" className="w-full">Send Reset Link</PrimaryButton>
          <SecondaryButton type="button" onClick={() => navigate('login')} className="w-full">Cancel</SecondaryButton>
        </form>
      )}
    </AuthShell>
  );
}

export function OnboardingPage() {
  const { profile, updateProfile, navigate } = useApp();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [avatarId, setAvatarId] = useState(profile?.avatarId || 'lavender');
  const [accent, setAccent] = useState<'violet' | 'coral' | 'mint'>(profile?.themeAccent || 'violet');

  const finish = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      displayName: displayName.trim() || 'Friend',
      username: username.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'friend',
      bio: bio.trim(),
      avatarId,
      themeAccent: accent,
    });
    navigate('dashboard');
  };

  return (
    <AuthShell title="Make it yours" subtitle="Pick your vibe before stepping inside.">
      <form onSubmit={finish} className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Display name</label>
            <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Username</label>
            <input required value={username} onChange={(e) => setUsername(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Short bio</label>
          <input value={bio} onChange={(e) => setBio(e.target.value)} className={inputCls} maxLength={180} placeholder="Something small you love..." />
        </div>
        <div>
          <p className="text-xs font-medium mb-2">Choose an avatar</p>
          <div className="grid grid-cols-6 gap-2">
            {AVATAR_PRESETS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAvatarId(a.id)}
                className={`h-11 rounded-xl bg-gradient-to-br ${a.bg} text-lg flex items-center justify-center cursor-pointer transition-transform ${
                  avatarId === a.id ? 'ring-2 ring-[var(--vb-accent)] scale-105' : 'opacity-75 hover:opacity-100'
                }`}
                aria-label={a.label}
              >
                {a.emoji}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium mb-2">Accent palette</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['violet', 'Lavender', 'bg-[#9275E8]'],
                ['coral', 'Warm Coral', 'bg-[#FF8D9E]'],
                ['mint', 'Soft Mint', 'bg-[#75C9A5]'],
              ] as const
            ).map(([id, label, dot]) => (
              <button
                key={id}
                type="button"
                onClick={() => setAccent(id)}
                className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 border cursor-pointer ${
                  accent === id ? 'border-[var(--vb-accent)] bg-[var(--vb-accent-soft)]' : 'border-[var(--vb-border)] bg-[var(--vb-surface-muted)]'
                }`}
              >
                <span className={`w-3 h-3 rounded-full ${dot}`} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
        <PrimaryButton type="submit" className="w-full">Enter Vita Bella</PrimaryButton>
      </form>
    </AuthShell>
  );
}
