# Security Specification & Payload-First TDD

## 1. Data Invariants

1. **Owner-Only Mutations**: Only the verified site owner (`request.auth.token.email == 'myrtleleafy@gmail.com'` with `email_verified == true`) may create, update, or delete any document in `siteProfile`, `milestones`, `habits`, `habitLogs`, `diaries`, `people`, `people/{personId}/photos`, `creativeItems`, `occasionCards`, `socialConnections`, or `learningTopics`.
2. **Visibility Isolation**: Public (unauthenticated or non-owner) `get` and `list` requests are strictly constrained to `resource.data.visibility == 'public'`. Private diaries, private people profiles, private shared photos, private cards, private social connections (e.g., WhatsApp), and private learning topics are unreadable to anyone other than the verified owner.
3. **Master Gate on Subcollections**: `people/{personId}/photos/{photoId}` cannot be created or updated unless the parent `/people/{personId}` document exists and belongs to the owner, and a photo cannot be marked `public` if its parent person profile is `private`.
4. **Strict Schema & Size Bounds**: Every document enforces exact allowed/required keys (`hasAll` + `hasOnly`), type validation, enum membership, array size limits, string `.size()` bounds, numeric range guards, and `isValidId()` path hardening.
5. **Immutable Ownership & Server Timestamps**: `ownerUid` must equal `request.auth.uid` on create and remain unchanged on update; `createdAt` and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads

1. **Unauthenticated Write**: Anonymous visitor attempts `create` on `/diaries/hack1` -> `PERMISSION_DENIED`.
2. **Non-Owner Authenticated Write**: Another signed-in Google user (`attacker@gmail.com`) attempts `create` on `/milestones/m1` -> `PERMISSION_DENIED`.
3. **Unverified Email Spoofing**: Token with `email: 'myrtleleafy@gmail.com'` and `email_verified: false` attempts `update` on `/siteProfile/main` -> `PERMISSION_DENIED`.
4. **Private Diary Scraping (`list`)**: Public visitor queries `/diaries` without `where('visibility', '==', 'public')` -> `PERMISSION_DENIED`.
5. **Private Person `get` Access**: Public visitor requests `/people/private_friend_1` where `visibility == 'private'` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: Owner sends `create` on `/people/p1` with extra ghost field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Identity Spoofing (`ownerUid`)**: Authenticated user sets `ownerUid: 'other_uid'` on `create` or modifies `ownerUid` on `update` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Write attempt with a 200-char or symbol-laden document ID `/diaries/../../etc` -> `PERMISSION_DENIED`.
9. **Resource Exhaustion / Oversized String**: Write attempt with `content` exceeding `15000` characters -> `PERMISSION_DENIED`.
10. **Array Element Poisoning**: `diaries` write with `tags: [123, 456]` (non-string elements) or `tags.size() > 8` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Client sends backdated `createdAt` or `updatedAt` != `request.time` -> `PERMISSION_DENIED`.
12. **Orphaned / Visibility-Leaked Photo**: Creating a `public` photo under a non-existent or `private` `/people/{personId}` parent -> `PERMISSION_DENIED`.
