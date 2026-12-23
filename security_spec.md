# VITA BELLA Security Specification

## 1. Data Invariants
1. **Strict Private Diary Isolation**: Documents under `/users/{userId}/diaryEntries`, `/moodEntries`, `/happinessNotes`, `/timeCapsules`, `/goals`, `/aiConversations`, `/aiMemories`, and `/pet` are readable, listable, writable, and deletable **strictly by `request.auth.uid == userId`**. Friends, best friends, and all other users receive `PERMISSION_DENIED`.
2. **PII Split Collection**: Public profiles at `/users/{userId}` never contain `email`, `phone`, `address`, or `pinHash`. Private account settings reside under `/users/{userId}/private/{docId}` (owner-only).
3. **Manual Social Separation**: `/posts` are strictly separate from diary entries. Only the post author can edit or delete a post; other users can only react (`/likes/{userId}`), comment (`/comments`), or read public/friends posts.
4. **Conversation Isolation**: Only UIDs in `participantIds` may read/write a conversation or its `/messages` subcollection.
5. **Immutable Ownership & Timestamps**: `ownerId`, `authorId`, `senderId`, `fromUid`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` are checked against `request.time`.
6. **Temporal Lock (Time Capsule)**: `unlockDate` cannot be forged earlier on update; opening a capsule (`isOpened: true`) requires verifying it is unlocked.
7. **ID & Size Hardening**: Every document ID path variable passes `isValidId(id)` (`<= 128`, `^[a-zA-Z0-9_\-]+$`), and every string/list field enforces explicit `.size()` bounds.

## 2. Dirty Dozen Malicious Payloads (All Must Fail with PERMISSION_DENIED)
1. **Cross-User Diary Read**: User B executes `get('/users/userA/diaryEntries/entry1')` -> DENIED.
2. **Cross-User Diary List**: User B queries `list('/users/userA/diaryEntries')` -> DENIED.
3. **Cross-User Mood Read**: User B executes `get('/users/userA/moodEntries/m1')` -> DENIED.
4. **Identity Spoofing on Diary Create**: User A writes `/users/userA/diaryEntries/e1` with `{ ownerId: 'userB' }` -> DENIED.
5. **Shadow Field Injection on Profile**: User A writes `/users/userA` with `{ ..., isAdmin: true, email: 'leak@example.com' }` -> DENIED.
6. **Poisoned Document ID**: User A writes `/users/userA/goals/bad$id/with/slash` or 200-char ID -> DENIED.
7. **Oversized Content Attack**: User A writes a 50,000-char diary entry or 100-item stickers array -> DENIED.
8. **Unauthorized Chat Read**: User C (not in `participantIds`) reads `/conversations/c1/messages/m1` -> DENIED.
9. **Spoofed Friend Request Sender**: User A creates `/friendRequests/r1` with `{ fromUid: 'userB', toUid: 'userC', status: 'accepted' }` -> DENIED.
10. **Friend Request Self-Accept**: User A accepts their own outgoing friend request -> DENIED.
11. **Post Ownership Hijack**: User B updates or deletes User A's `/posts/p1` -> DENIED.
12. **Client-Side Report Reading**: User A queries `list('/reports')` -> DENIED.
