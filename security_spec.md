# NicheScope Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document in `/users/{userId}`, `/users/{userId}/savedIdeas/{ideaId}`, and `/users/{userId}/searchHistory/{historyId}` belongs exclusively to `userId` (`request.auth.uid == userId`).
2. **Verified Email**: Write operations require `request.auth.token.email_verified == true`.
3. **Master Gate Relational Sync**: A `SavedIdea` or `SearchHistoryItem` cannot be created unless the parent `/users/{userId}` document already exists (`exists(...)`), preventing orphaned subcollection writes.
4. **Strict Keys & Schema**: No unverified shadow fields (`keys().hasAll(...)` + `keys().hasOnly(...)`). All strings enforce `.size()` bounds; enum fields (`format`, `competitionLevel`) are strictly allowlisted.
5. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and never change on update. `uid` must equal `request.auth.uid` and `userId`, and cannot change.
6. **PII Isolation**: User emails and profiles under `/users/{userId}` are never listable and only readable by the owning user.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Read/Write**: Read or write `/users/u1/savedIdeas/i1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User Read (PII Leak)**: User `u2` reads `/users/u1` or `/users/u1/savedIdeas/i1` -> `PERMISSION_DENIED`.
3. **Cross-User List Scraping**: User `u2` lists `/users` or `/users/u1/searchHistory` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User `u1` creates `/users/u1/savedIdeas/i1` with `uid: "u2"` -> `PERMISSION_DENIED`.
5. **Unverified Email Write**: User `u1` with `email_verified: false` attempts to create `/users/u1` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: User `u1` creates `/users/u1` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Orphaned Subcollection Write**: User `u1` creates `/users/u1/savedIdeas/i1` before `/users/u1` exists -> `PERMISSION_DENIED`.
8. **ID Poisoning**: User `u1` creates `/users/u1/savedIdeas/bad$id/../../../x` or >128 char ID -> `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB String)**: User `u1` writes a 2000-character `title` on `SavedIdea` -> `PERMISSION_DENIED`.
10. **Invalid Enum Poisoning**: User `u1` writes `format: "podcast"` on `SavedIdea` or `competitionLevel: "Impossible"` on `SearchHistoryItem` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Forgery**: User `u1` writes `createdAt` in the past instead of `serverTimestamp()` (`request.time`) -> `PERMISSION_DENIED`.
12. **Immutable Field Mutation**: User `u1` attempts to update `uid` or `createdAt` on `/users/u1` -> `PERMISSION_DENIED`.
