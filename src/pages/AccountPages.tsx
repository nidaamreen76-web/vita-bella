import React, { useState } from 'react';
import { Bell, CheckCheck, Download, LogOut, Shield, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AVATAR_PRESETS, formatRelativeTime } from '../lib/constants';
import { Avatar, EmptyState, inputCls, PageHeader, PrimaryButton, SecondaryButton } from '../components/ui';

export function NotificationsPage() {
  const { data, markNotificationRead, markAllNotificationsRead, navigate } = useApp();
  const list = data?.notifications || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        subtitle="Social updates, messages, and game invites — never private diary or mood details."
        action={
          <SecondaryButton onClick={markAllNotificationsRead} disabled={list.every((n) => n.read)}>
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Read</span>
          </SecondaryButton>
        }
      />

      {list.length === 0 ? (
        <EmptyState icon={<Bell className="w-6 h-6" />} title="All caught up" description="You have no new notifications right now." />
      ) : (
        <div className="vb-card divide-y divide-[var(--vb-border)] overflow-hidden">
          {list.map((n) => (
            <button
              key={n.id}
              onClick={() => {
                markNotificationRead(n.id);
                if (n.linkPath) navigate(n.linkPath);
              }}
              className={`w-full p-4 sm:p-5 text-left flex items-start justify-between gap-4 hover:bg-[var(--vb-surface-muted)]/60 transition-colors cursor-pointer ${
                !n.read ? 'bg-[var(--vb-accent-soft)]/35' : ''
              }`}
            >
              <div className="min-w-0">
                <p className="font-semibold text-sm">{n.title}</p>
                <p className="text-xs text-[var(--vb-muted)] mt-0.5">{n.body}</p>
              </div>
              <span className="text-[11px] text-[var(--vb-muted)] whitespace-nowrap shrink-0">
                {formatRelativeTime(n.createdAt)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { profile, updateProfile, navigate } = useApp();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [photoUrl, setPhotoUrl] = useState(profile?.photoUrl || '');
  const [avatarId, setAvatarId] = useState(profile?.avatarId || 'lavender');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      displayName: displayName.trim() || 'Friend',
      username: username.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'friend',
      bio: bio.trim(),
      photoUrl: photoUrl.trim(),
      avatarId,
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Your Profile"
        subtitle="Only your public-safe details are visible to friends. Your email, diary, and moods always stay private."
        action={<SecondaryButton onClick={() => navigate('settings')}>Settings</SecondaryButton>}
      />

      <form onSubmit={handleSave} className="vb-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-4">
          <Avatar avatarId={avatarId} photoUrl={photoUrl} name={displayName || 'You'} size="xl" />
          <div>
            <h2 className="font-display text-xl font-bold">{displayName || 'Your Name'}</h2>
            <p className="text-sm text-[var(--vb-muted)]">@{username || 'username'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Display name</label>
            <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputCls} maxLength={60} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Username</label>
            <input required value={username} onChange={(e) => setUsername(e.target.value)} className={inputCls} maxLength={32} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Short bio</label>
          <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className={inputCls} maxLength={280} />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Profile photo URL (optional)</label>
          <input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://..." className={inputCls} />
        </div>

        <div>
          <p className="text-xs font-medium mb-2">Or pick an illustrated avatar</p>
          <div className="grid grid-cols-6 gap-2">
            {AVATAR_PRESETS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setAvatarId(a.id);
                  setPhotoUrl('');
                }}
                className={`h-12 rounded-xl bg-gradient-to-br ${a.bg} text-xl flex items-center justify-center cursor-pointer ${
                  avatarId === a.id && !photoUrl ? 'ring-2 ring-[var(--vb-accent)]' : 'opacity-75 hover:opacity-100'
                }`}
              >
                {a.emoji}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <PrimaryButton type="submit">Save Profile</PrimaryButton>
        </div>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const {
    profile,
    settings,
    isDemo,
    themeMode,
    accent,
    fontScale,
    setThemeMode,
    setAccent,
    setFontScale,
    updateProfile,
    updateSettings,
    setDiaryPin,
    blockedUsers,
    unblockUser,
    exportAllData,
    deleteAllDiaryData,
    logout,
    toast,
  } = useApp();

  const [newPin, setNewPin] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Settings & Privacy"
        subtitle="Customize appearance, protect your private diary with a PIN, and control what friends can see."
      />

      {/* Appearance */}
      <section className="vb-card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Appearance</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--vb-muted)] mb-2">Theme mode</p>
            <div className="inline-flex p-1 rounded-xl bg-[var(--vb-surface-muted)]">
              {(['light', 'dark'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setThemeMode(m);
                    updateSettings({ themeMode: m });
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    themeMode === m ? 'bg-[var(--vb-surface)] text-[var(--vb-accent)] shadow-sm' : 'text-[var(--vb-muted)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-[var(--vb-muted)] mb-2">Accent palette</p>
            <div className="flex gap-2">
              {(['violet', 'coral', 'mint'] as const).map((a) => (
                <button
                  key={a}
                  onClick={() => {
                    setAccent(a);
                    updateProfile({ themeAccent: a });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                    accent === a ? 'border-[var(--vb-accent)] bg-[var(--vb-accent-soft)]' : 'border-[var(--vb-border)] bg-[var(--vb-surface-muted)]'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-[var(--vb-muted)] mb-2">Text size</p>
            <div className="inline-flex p-1 rounded-xl bg-[var(--vb-surface-muted)]">
              {(['sm', 'md', 'lg'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setFontScale(s);
                    updateSettings({ fontScale: s });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase cursor-pointer ${
                    fontScale === s ? 'bg-[var(--vb-surface)] text-[var(--vb-accent)] shadow-sm' : 'text-[var(--vb-muted)]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Diary Security */}
      <section className="vb-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[var(--vb-accent)]" />
          <h2 className="font-display text-lg font-bold">Private Diary Security</h2>
        </div>
        <p className="text-xs text-[var(--vb-muted)]">
          Diary entries, voice recordings, moods, and AI chats are strictly owner-only in Firestore rules. Add an optional PIN lock on this app screen.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
            placeholder="4–8 digit PIN"
            className={`${inputCls} w-44`}
          />
          <PrimaryButton
            disabled={newPin.length < 4}
            onClick={async () => {
              await setDiaryPin(newPin);
              setNewPin('');
            }}
          >
            {settings?.pinEnabled ? 'Update PIN' : 'Enable PIN'}
          </PrimaryButton>
          {settings?.pinEnabled && (
            <SecondaryButton onClick={() => setDiaryPin(null)}>Disable PIN</SecondaryButton>
          )}
        </div>
      </section>

      {/* Privacy & Notifications */}
      <section className="vb-card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Privacy & Notifications</h2>
        <div className="divide-y divide-[var(--vb-border)]">
          {(
            [
              ['Private profile (hide from Find Friends)', Boolean(profile?.isPrivateProfile), () => updateProfile({ isPrivateProfile: !profile?.isPrivateProfile })],
              ['Show online status to friends', Boolean(profile?.showOnlineStatus), () => updateProfile({ showOnlineStatus: !profile?.showOnlineStatus })],
              ['Allow incoming friend requests', Boolean(profile?.allowFriendRequests), () => updateProfile({ allowFriendRequests: !profile?.allowFriendRequests })],
              ['Friend request notifications', Boolean(settings?.notifyFriendRequests), () => updateSettings({ notifyFriendRequests: !settings?.notifyFriendRequests })],
              ['Message notifications', Boolean(settings?.notifyMessages), () => updateSettings({ notifyMessages: !settings?.notifyMessages })],
              ['Game invite notifications', Boolean(settings?.notifyGames), () => updateSettings({ notifyGames: !settings?.notifyGames })],
              ['Social reaction notifications', Boolean(settings?.notifySocial), () => updateSettings({ notifySocial: !settings?.notifySocial })],
            ] as const
          ).map(([label, checked, toggle]) => (
            <div key={label} className="py-3 flex items-center justify-between gap-4">
              <span className="text-sm">{label}</span>
              <button
                type="button"
                onClick={() => {
                  toggle();
                  toast('Preference saved.', 'success');
                }}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                  checked ? 'bg-[var(--vb-accent)]' : 'bg-[var(--vb-muted)]/30'
                }`}
                aria-pressed={checked}
                aria-label={label}
              >
                <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Blocked Users */}
      {blockedUsers.length > 0 && (
        <section className="vb-card p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">Blocked Users</h2>
          {blockedUsers.map((b) => (
            <div key={b.id} className="flex items-center justify-between text-sm py-1">
              <span>@{b.blockedUsername}</span>
              <SecondaryButton onClick={() => unblockUser(b.id)} className="text-xs min-h-[34px]">Unblock</SecondaryButton>
            </div>
          ))}
        </section>
      )}

      {/* Data & Account */}
      <section className="vb-card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Data & Account</h2>
        <p className="text-xs text-[var(--vb-muted)]">
          Mode: {isDemo ? 'Local Demo Mode (browser-only storage, not server-secured).' : 'Firebase Cloud Account (authenticated & synced).'}
        </p>
        <div className="flex flex-wrap gap-2.5">
          <SecondaryButton onClick={exportAllData}><Download className="w-4 h-4" /><span>Export My Data (JSON)</span></SecondaryButton>
          {!confirmClear ? (
            <SecondaryButton onClick={() => setConfirmClear(true)} className="text-[#C94350] dark:text-[#FFA3AC]">
              <Trash2 className="w-4 h-4" /><span>Delete All Diary Entries</span>
            </SecondaryButton>
          ) : (
            <PrimaryButton
              onClick={async () => {
                await deleteAllDiaryData();
                setConfirmClear(false);
              }}
              className="bg-[#D94F5C] hover:bg-[#C13C49]"
            >
              Confirm Permanent Delete
            </PrimaryButton>
          )}
          <SecondaryButton onClick={logout}><LogOut className="w-4 h-4" /><span>Sign Out</span></SecondaryButton>
        </div>
      </section>
    </div>
  );
}
