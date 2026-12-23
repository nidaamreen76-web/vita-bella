import React, { useState } from 'react';
import { Flag, Heart, MessageSquare, Send, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRelativeTime, isSafeUrl } from '../lib/constants';
import type { PostComment, SocialPost } from '../lib/types';
import { Avatar, EmptyState, inputCls, PageHeader, PrimaryButton, SafeImage } from '../components/ui';

const REACTIONS = ['💜', '✨', '🌸', '🎉', '🤗'];

export function FeedPage() {
  const {
    data,
    profile,
    createPost,
    toggleLikePost,
    deletePost,
    addPostComment,
    loadPostComments,
    reportItem,
  } = useApp();

  const [content, setContent] = useState('');
  const [category, setCategory] = useState<SocialPost['category']>('moment');
  const [visibility, setVisibility] = useState<SocialPost['visibility']>('friends');
  const [photoUrl, setPhotoUrl] = useState('');
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, PostComment[]>>({});
  const [commentDraft, setCommentDraft] = useState('');

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    await createPost(content, category, visibility, photoUrl.trim() || undefined);
    setContent('');
    setPhotoUrl('');
  };

  const toggleComments = async (postId: string) => {
    if (openCommentsId === postId) {
      setOpenCommentsId(null);
      return;
    }
    setOpenCommentsId(postId);
    const list = await loadPostComments(postId);
    setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
  };

  const handleAddComment = async (postId: string) => {
    if (!commentDraft.trim()) return;
    const text = commentDraft.trim();
    setCommentDraft('');
    await addPostComment(postId, text);
    setCommentsByPost((prev) => ({
      ...prev,
      [postId]: [
        ...(prev[postId] || []),
        { id: `local-${Date.now()}`, authorId: profile?.uid || '', authorName: profile?.displayName || 'You', text, createdAt: new Date().toISOString() },
      ],
    }));
  };

  const posts = data?.posts || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Little Moments"
        subtitle="A separate, joyful feed for things you intentionally choose to share — private diary entries are never posted here."
      />

      <form onSubmit={handlePublish} className="vb-card p-5 sm:p-6 space-y-3">
        <div className="flex items-start gap-3">
          <Avatar avatarId={profile?.avatarId} photoUrl={profile?.photoUrl} name={profile?.displayName || 'You'} size="sm" />
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share a positive thought, small achievement, or sunny photo..."
            className={`${inputCls} resize-none`}
            maxLength={2000}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value as SocialPost['category'])} className={`${inputCls} w-auto py-2 text-xs`}>
              <option value="moment">Daily moment</option>
              <option value="thought">Positive thought</option>
              <option value="achievement">Achievement</option>
              <option value="photo">Photo</option>
            </select>
            <select value={visibility} onChange={(e) => setVisibility(e.target.value as SocialPost['visibility'])} className={`${inputCls} w-auto py-2 text-xs`}>
              <option value="friends">Friends only</option>
              <option value="public">Public</option>
            </select>
            <input
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="Optional image URL"
              className={`${inputCls} w-44 py-2 text-xs`}
            />
          </div>
          <PrimaryButton type="submit" disabled={!content.trim()}>
            <Send className="w-4 h-4" />
            <span>Share Moment</span>
          </PrimaryButton>
        </div>
      </form>

      {posts.length === 0 ? (
        <EmptyState title="No shared moments yet" description="Be the first to share a bright little moment with your circle." />
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const mine = post.authorId === profile?.uid;
            const comments = commentsByPost[post.id] || [];
            return (
              <article key={post.id} className="vb-card p-5 sm:p-6 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar avatarId={post.authorAvatar} name={post.authorName} size="sm" />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm truncate">{post.authorName}</p>
                      <p className="text-xs text-[var(--vb-muted)]">
                        @{post.authorUsername || 'member'} · {formatRelativeTime(post.createdAt)} · {post.visibility}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {mine ? (
                      <button
                        onClick={() => deletePost(post.id)}
                        className="p-2 rounded-lg text-[var(--vb-muted)] hover:text-[#D94F5C] cursor-pointer"
                        aria-label="Delete post"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => reportItem('post', post.id, 'Reported from Little Moments')}
                        className="p-2 rounded-lg text-[var(--vb-muted)] hover:text-[#D94F5C] cursor-pointer"
                        aria-label="Report post"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{post.content}</p>
                {post.photoUrl && isSafeUrl(post.photoUrl) && (
                  <SafeImage src={post.photoUrl} alt="Shared moment" className="w-full max-h-80 object-cover rounded-2xl border border-[var(--vb-border)]" />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--vb-border)]">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleLikePost(post.id, '💜')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        post.likedByMe ? 'bg-[var(--vb-accent-soft)] text-[var(--vb-accent)]' : 'bg-[var(--vb-surface-muted)] text-[var(--vb-muted)]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${post.likedByMe ? 'fill-current' : ''}`} />
                      <span className="tabular-nums">{post.likeCount}</span>
                    </button>
                    <button
                      onClick={() => toggleComments(post.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--vb-surface-muted)] text-[var(--vb-muted)] cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span className="tabular-nums">{post.commentCount}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    {REACTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => toggleLikePost(post.id, emoji)}
                        className="w-8 h-8 rounded-lg hover:bg-[var(--vb-surface-muted)] text-sm cursor-pointer"
                        aria-label={`React ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                {openCommentsId === post.id && (
                  <div className="pt-3 space-y-2.5 border-t border-[var(--vb-border)]">
                    {comments.map((c) => (
                      <div key={c.id} className="text-xs bg-[var(--vb-surface-muted)] rounded-xl px-3.5 py-2">
                        <span className="font-semibold">{c.authorName}: </span>
                        <span className="text-[var(--vb-muted)]">{c.text}</span>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        placeholder="Write a kind comment..."
                        className={`${inputCls} py-2 text-xs`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddComment(post.id);
                        }}
                      />
                      <PrimaryButton onClick={() => handleAddComment(post.id)} className="text-xs min-h-[36px] px-3.5">
                        Post
                      </PrimaryButton>
                    </div>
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
