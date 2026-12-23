import React, { useEffect, useRef, useState } from 'react';
import {
  Flag,
  MessageCircle,
  Mic,
  Plus,
  Search,
  Send,
  ShieldBan,
  Smile,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STICKERS, formatRelativeTime, isSafeUrl } from '../lib/constants';
import { realtime } from '../lib/realtime';
import type { UserProfile } from '../lib/types';
import {
  Avatar,
  EmptyState,
  inputCls,
  PageHeader,
  PrimaryButton,
  SafeImage,
  SecondaryButton,
} from '../components/ui';

function CircleTabs({ active }: { active: 'friends' | 'friend-requests' | 'find-friends' | 'private-chat' | 'group-chat' }) {
  const { navigate, data, profile } = useApp();
  const pending = (data?.friendRequests || []).filter((r) => r.status === 'pending' && r.toUid === profile?.uid).length;
  return (
    <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--vb-surface-muted)] w-fit max-w-full overflow-x-auto">
      {(
        [
          ['friends', 'Friends'],
          ['friend-requests', pending > 0 ? `Requests (${pending})` : 'Requests'],
          ['find-friends', 'Find Friends'],
          ['private-chat', 'Private Chat'],
          ['group-chat', 'Group Chat'],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          onClick={() => navigate(id)}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            active === id
              ? 'bg-[var(--vb-surface)] text-[var(--vb-accent)] shadow-sm'
              : 'text-[var(--vb-muted)] hover:text-[var(--vb-text)]'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function FriendsPage() {
  const {
    data,
    onlineUserIds,
    navigate,
    ensureDmConversation,
    removeFriendship,
    blockUser,
    reportItem,
  } = useApp();

  const friends = data?.friendships || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Circle"
        subtitle="Your trusted friends — they can chat and visit your shared garden, never your private diary."
        action={<PrimaryButton onClick={() => navigate('find-friends')}><UserPlus className="w-4 h-4" /><span>Find Friends</span></PrimaryButton>}
      />
      <CircleTabs active="friends" />

      {friends.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="Your circle is waiting for friends"
          description="Search by username to send a friend request and start messaging."
          action={<PrimaryButton onClick={() => navigate('find-friends')}>Find Friends</PrimaryButton>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {friends.map((f) => {
            const friendUid = f.userA === f.userB ? f.userA : (f.users.find((u) => u !== data?.pet.ownerId) || f.userB);
            const name = f.friendName || f.friendUsername || `Friend ${friendUid.slice(0, 5)}`;
            const username = f.friendUsername || friendUid.slice(0, 8);
            const isOnline = onlineUserIds.includes(friendUid);
            return (
              <div key={f.id} className="vb-card p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar avatarId={f.friendAvatar || 'coral'} name={name} size="md" />
                  <div className="min-w-0">
                    <p className="font-display font-bold truncate">{name}</p>
                    <p className="text-xs text-[var(--vb-muted)] truncate">
                      @{username} {isOnline ? '· Online now' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <SecondaryButton
                    onClick={async () => {
                      await ensureDmConversation(friendUid, name);
                      navigate('private-chat');
                    }}
                    className="px-3 min-h-[38px]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Chat</span>
                  </SecondaryButton>
                  <button
                    onClick={() => removeFriendship(f.id)}
                    className="p-2 rounded-xl text-[var(--vb-muted)] hover:text-[#D94F5C] hover:bg-[var(--vb-surface-muted)] cursor-pointer"
                    title="Remove friend"
                    aria-label="Remove friend"
                  >
                    <UserMinus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => blockUser(friendUid, username)}
                    className="p-2 rounded-xl text-[var(--vb-muted)] hover:text-[#D94F5C] hover:bg-[var(--vb-surface-muted)] cursor-pointer"
                    title="Block user"
                    aria-label="Block user"
                  >
                    <ShieldBan className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => reportItem('user', friendUid, 'Inappropriate behavior')}
                    className="p-2 rounded-xl text-[var(--vb-muted)] hover:text-[#E06C75] hover:bg-[var(--vb-surface-muted)] cursor-pointer"
                    title="Report user"
                    aria-label="Report user"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FriendRequestsPage() {
  const { data, profile, respondFriendRequest } = useApp();
  const incoming = (data?.friendRequests || []).filter((r) => r.toUid === profile?.uid && r.status === 'pending');
  const outgoing = (data?.friendRequests || []).filter((r) => r.fromUid === profile?.uid && r.status === 'pending');

  return (
    <div className="space-y-5">
      <PageHeader title="Friend Requests" subtitle="Review incoming invitations and pending requests you sent." />
      <CircleTabs active="friend-requests" />

      <div className="space-y-4">
        <h2 className="font-display text-lg font-bold">Incoming ({incoming.length})</h2>
        {incoming.length === 0 ? (
          <div className="vb-card p-6 text-sm text-[var(--vb-muted)]">No pending incoming friend requests right now.</div>
        ) : (
          <div className="space-y-3">
            {incoming.map((r) => (
              <div key={r.id} className="vb-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar name={r.fromName || r.fromUsername} avatarId="berry" size="md" />
                  <div>
                    <p className="font-display font-bold">{r.fromName}</p>
                    <p className="text-xs text-[var(--vb-muted)]">@{r.fromUsername} · {formatRelativeTime(r.createdAt)}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <SecondaryButton onClick={() => respondFriendRequest(r.id, 'rejected')}>Decline</SecondaryButton>
                  <PrimaryButton onClick={() => respondFriendRequest(r.id, 'accepted')}>Accept</PrimaryButton>
                </div>
              </div>
            ))}
          </div>
        )}

        <h2 className="font-display text-lg font-bold pt-2">Sent ({outgoing.length})</h2>
        {outgoing.length === 0 ? (
          <div className="vb-card p-6 text-sm text-[var(--vb-muted)]">No outgoing requests waiting.</div>
        ) : (
          <div className="space-y-3">
            {outgoing.map((r) => (
              <div key={r.id} className="vb-card p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">{r.toName}</p>
                  <p className="text-xs text-[var(--vb-muted)]">@{r.toUsername} · Pending</p>
                </div>
                <span className="text-xs text-[var(--vb-muted)]">{formatRelativeTime(r.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function FindFriendsPage() {
  const { searchUsers, sendFriendRequest, data } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);

  const runSearch = async (term = query) => {
    setLoading(true);
    const list = await searchUsers(term);
    setResults(list);
    setLoading(false);
  };

  useEffect(() => {
    runSearch('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sentUids = new Set((data?.friendRequests || []).filter((r) => r.status === 'pending').map((r) => r.toUid));

  return (
    <div className="space-y-5">
      <PageHeader title="Find Friends" subtitle="Search public profiles by username or name to grow your circle." />
      <CircleTabs active="find-friends" />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch();
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--vb-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by username (e.g. ariablooms)..."
            className={`${inputCls} pl-10`}
          />
        </div>
        <PrimaryButton type="submit" disabled={loading}>Search</PrimaryButton>
      </form>

      {loading ? (
        <p className="text-sm text-[var(--vb-muted)]">Searching profiles...</p>
      ) : results.length === 0 ? (
        <EmptyState title="No people found" description="Try a shorter username or invite friends to create a Vita Bella account." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((u) => (
            <div key={u.uid} className="vb-card p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar avatarId={u.avatarId} photoUrl={u.photoUrl} name={u.displayName} size="md" />
                <div className="min-w-0">
                  <p className="font-display font-bold truncate">{u.displayName}</p>
                  <p className="text-xs text-[var(--vb-muted)] truncate">@{u.username}</p>
                  {u.bio && <p className="text-xs text-[var(--vb-muted)] line-clamp-1 mt-0.5">{u.bio}</p>}
                </div>
              </div>
              <PrimaryButton
                disabled={sentUids.has(u.uid)}
                onClick={() => sendFriendRequest({ uid: u.uid, displayName: u.displayName, username: u.username })}
                className="text-xs px-3.5 min-h-[38px]"
              >
                {sentUids.has(u.uid) ? 'Sent' : 'Add'}
              </PrimaryButton>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ChatWorkspace({ mode }: { mode: 'dm' | 'group' }) {
  const {
    data,
    profile,
    activeConvId,
    setActiveConvId,
    sendChatMessage,
    deleteChatMessage,
    createGroupConversation,
    toast,
  } = useApp();

  const conversations = (data?.conversations || []).filter((c) => c.type === mode);
  const currentConv = conversations.find((c) => c.id === activeConvId) || conversations[0] || null;
  const messages = currentConv ? data?.messagesByConv[currentConv.id] || [] : [];

  const [text, setText] = useState('');
  const [showStickers, setShowStickers] = useState(false);
  const [typingName, setTypingName] = useState<string | null>(null);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [recording, setRecording] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    if (!currentConv) return;
    realtime.send({ type: 'chat:join', convId: currentConv.id });
    const unsub = realtime.subscribe((ev) => {
      if (ev.type === 'chat:typing' && ev.convId === currentConv.id && ev.userId !== profile?.uid) {
        setTypingName(ev.isTyping ? String(ev.userName || 'Friend') : null);
      }
    });
    return () => unsub();
  }, [currentConv, profile?.uid]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentConv || !text.trim()) return;
    await sendChatMessage(currentConv.id, text.trim(), 'text');
    setText('');
    realtime.send({ type: 'chat:typing', isTyping: false });
  };

  const handleVoiceToggle = async () => {
    if (!currentConv) return;
    if (recording && recRef.current) {
      recRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      recRef.current = mr;
      const start = Date.now();
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const sec = Math.max(1, Math.round((Date.now() - start) / 1000));
        sendChatMessage(currentConv.id, `Voice note (${sec}s)`, 'voice', undefined, sec);
      };
      mr.start();
      setRecording(true);
    } catch {
      toast('Microphone permission denied.', 'error');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupTitle.trim()) return;
    await createGroupConversation(groupTitle, selectedFriends);
    setGroupTitle('');
    setSelectedFriends([]);
    setCreatingGroup(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'dm' ? 'Private Chat' : 'Group Chat'}
        subtitle={
          mode === 'dm'
            ? 'Real-time conversations with people in your circle.'
            : 'Hang out together with your favorite friends.'
        }
        action={
          mode === 'group' ? (
            <PrimaryButton onClick={() => setCreatingGroup((v) => !v)}>
              <Plus className="w-4 h-4" />
              <span>New Group</span>
            </PrimaryButton>
          ) : undefined
        }
      />
      <CircleTabs active={mode === 'dm' ? 'private-chat' : 'group-chat'} />

      {creatingGroup && mode === 'group' && (
        <form onSubmit={handleCreateGroup} className="vb-card p-5 space-y-3">
          <h3 className="font-display font-bold">Create a group chat</h3>
          <input
            required
            value={groupTitle}
            onChange={(e) => setGroupTitle(e.target.value)}
            placeholder="Group name (e.g. Weekend Coffee Crew)"
            className={inputCls}
          />
          <div className="flex flex-wrap gap-2">
            {(data?.friendships || []).map((f) => {
              const uid = f.users.find((u) => u !== profile?.uid) || f.userB;
              const picked = selectedFriends.includes(uid);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() =>
                    setSelectedFriends((prev) => (picked ? prev.filter((x) => x !== uid) : [...prev, uid]))
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    picked ? 'bg-[var(--vb-accent)] text-white' : 'bg-[var(--vb-surface-muted)] text-[var(--vb-text)]'
                  }`}
                >
                  {f.friendName || f.friendUsername || uid}
                </button>
              );
            })}
          </div>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setCreatingGroup(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">Create Group</PrimaryButton>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <aside className="lg:col-span-4 vb-card p-3 space-y-1 max-h-[540px] overflow-y-auto">
          {conversations.length === 0 ? (
            <p className="p-4 text-sm text-[var(--vb-muted)]">
              {mode === 'dm' ? 'Start a chat from your Friends list.' : 'Create your first group chat above.'}
            </p>
          ) : (
            conversations.map((c) => {
              const active = c.id === currentConv?.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveConvId(c.id)}
                  className={`w-full p-3 rounded-xl flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    active ? 'bg-[var(--vb-accent-soft)]' : 'hover:bg-[var(--vb-surface-muted)]'
                  }`}
                >
                  <Avatar name={c.title} avatarId={c.type === 'group' ? 'mint' : 'coral'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm truncate">{c.title}</p>
                    <p className="text-xs text-[var(--vb-muted)] truncate">{c.lastMessageText || 'No messages yet'}</p>
                  </div>
                </button>
              );
            })
          )}
        </aside>

        <div className="lg:col-span-8 vb-card flex flex-col h-[540px] overflow-hidden">
          {!currentConv ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center text-sm text-[var(--vb-muted)]">
              Select a conversation to begin chatting.
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-[var(--vb-border)] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Avatar name={currentConv.title} avatarId={currentConv.type === 'group' ? 'mint' : 'coral'} size="sm" />
                  <div>
                    <p className="font-display font-bold text-sm">{currentConv.title}</p>
                    <p className="text-[11px] text-[var(--vb-muted)]">
                      {typingName ? `${typingName} is typing...` : `${currentConv.participantIds.length} participants`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                {messages.map((m) => {
                  const mine = m.senderId === profile?.uid;
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <div className="flex items-center gap-1.5 group max-w-[82%]">
                        {mine && (
                          <button
                            onClick={() => deleteChatMessage(currentConv.id, m.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-[var(--vb-muted)] hover:text-[#D94F5C] cursor-pointer transition-opacity"
                            aria-label="Delete message"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <div
                          className={`px-4 py-2.5 rounded-2xl text-sm break-words ${
                            m.kind === 'sticker'
                              ? 'text-4xl bg-transparent px-1'
                              : mine
                              ? 'bg-[var(--vb-accent)] text-white rounded-br-md'
                              : 'bg-[var(--vb-surface-muted)] text-[var(--vb-text)] rounded-bl-md'
                          }`}
                        >
                          {!mine && mode === 'group' && (
                            <p className="text-[11px] font-semibold opacity-75 mb-0.5">{m.senderName}</p>
                          )}
                          {m.kind === 'image' && m.mediaUrl && isSafeUrl(m.mediaUrl) ? (
                            <SafeImage src={m.mediaUrl} alt="Shared photo" className="rounded-xl max-h-48 object-cover mb-1" />
                          ) : null}
                          <span>{m.text}</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-[var(--vb-muted)] mt-1 px-1">
                        {formatRelativeTime(m.createdAt)}
                      </span>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              {showStickers && (
                <div className="px-4 py-2 border-t border-[var(--vb-border)] flex gap-2 overflow-x-auto bg-[var(--vb-surface-muted)]/60">
                  {STICKERS.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        sendChatMessage(currentConv.id, s, 'sticker');
                        setShowStickers(false);
                      }}
                      className="text-2xl hover:scale-110 transition-transform cursor-pointer shrink-0"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSend} className="p-3 border-t border-[var(--vb-border)] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowStickers((v) => !v)}
                  className="min-h-[42px] min-w-[42px] rounded-xl bg-[var(--vb-surface-muted)] flex items-center justify-center text-[var(--vb-muted)] hover:text-[var(--vb-text)] cursor-pointer shrink-0"
                  aria-label="Send sticker"
                >
                  <Smile className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  className={`min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center cursor-pointer shrink-0 ${
                    recording ? 'bg-[#E06C75] text-white' : 'bg-[var(--vb-surface-muted)] text-[var(--vb-muted)]'
                  }`}
                  aria-label="Record voice message"
                >
                  <Mic className="w-4 h-4" />
                </button>
                <input
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    realtime.send({ type: 'chat:typing', isTyping: e.target.value.length > 0 });
                  }}
                  placeholder="Write a message..."
                  className={`${inputCls} flex-1`}
                />
                <PrimaryButton type="submit" disabled={!text.trim()} className="px-4">
                  <Send className="w-4 h-4" />
                </PrimaryButton>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export const PrivateChatPage = () => <ChatWorkspace mode="dm" />;
export const GroupChatPage = () => <ChatWorkspace mode="group" />;
