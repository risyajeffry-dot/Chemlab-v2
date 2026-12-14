# Security Specification — ChemLab Cloud Progress & Multiplayer Rooms

## 1. Data Invariants
1. **Verified Identity**: Only signed-in users with `request.auth.token.email_verified == true` can access `/users/{userId}`, `/rooms/{roomCode}`, or `/rooms/{roomCode}/participants/{participantId}`.
2. **Strict Owner Isolation (`/users/{userId}`)**: Players can only `get`, `create`, `update`, or `delete` their own `/users/{request.auth.uid}` document (`allow list: if false` prevents any user enumeration). No PII (such as email/phone) is stored in Firestore.
3. **No Room Scraping (`/rooms`)**: `allow list` on `/rooms` is strictly `false`. Players look up a room strictly by exact `roomCode` (`get`).
4. **Immutable Ownership & Birth Timestamps**: `uid` and `createdAt` on `/users/{userId}`, `hostId`, `code`, and `createdAt` on `/rooms/{roomCode}`, and `uid`, `roomCode`, and `joinedAt` on `/rooms/{roomCode}/participants/{participantId}` can never change after creation.
5. **Atomic Join & Leave**: Joining creates `/participants/{uid}` AND increments `participantCount` on `/rooms/{roomCode}` atomically (`participantCount <= 3`, `started == false`). Leaving deletes `/participants/{uid}` and decrements `participantCount` by `-1`.
6. **Host-Only Match Control & Self-Only Participant Progress**: Only `hostId == request.auth.uid` can configure/start matches, and participants can only write to their own `/participants/{request.auth.uid}` document.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Access**: Creating/reading `/users/u1` or `/rooms/ABCDE` with `request.auth == null`.
2. **Cross-User Profile Read/Write**: User A attempting `get`/`update` on `/users/{userB_uid}`.
3. **User Enumeration**: Querying `list` on `/users`.
4. **Spoofed UID / Host UID**: Creating `/users/{uid}` with `uid: "other"` or `/rooms/ABCDE` with `hostId: "victim"`.
5. **Shadow Field Injection**: Sending extra ghost field `isAdmin: true` or `isVerified: true` in `/users/{uid}` or `/rooms/{code}`.
6. **Client-Spoofed Timestamp**: Sending hardcoded `createdAt` / `updatedAt` instead of `request.time`.
7. **Room List Scraping**: Querying `list` on `/rooms`.
8. **Non-Host Match Start**: Non-host updating `started: true` or `matchSeq` on `/rooms/ABCDE`.
9. **Join Started or Full Room**: Joining when `existing().started == true` or `existing().participantCount >= 3`.
10. **Cross-User Score Tampering**: Player A updating `/rooms/ABCDE/participants/{playerB_uid}`.
11. **Oversized ID / Array Poisoning**: Document ID > 128 chars or unbounded array (`unlockedPeriodicElements.size() > 150`).
12. **Out-of-Bounds Match Seq / Count**: Non-sequential `matchSeq` jump or `totalRounds > 50`.
