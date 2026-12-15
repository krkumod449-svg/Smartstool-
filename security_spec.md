# Security Specification — All-in-One Smart Tools Firestore Rules

## 1. Data Invariants
1. Every document under `/users/{userId}` contains private PII (`email`, `displayName`) and may only be read or modified by its owner (`request.auth.uid == userId`) or a verified Admin.
2. Every document under `/users/{userId}/resumes/{resumeId}` must belong to an existing parent `/users/{userId}` document (Master Gate) and enforce `ownerId == request.auth.uid`.
3. Users may never create or modify `/admins/{adminId}` documents or inject RBAC/role fields (`role`, `isAdmin`, `subscriptionStatus`) into `/users/{userId}`.
4. All document IDs (`userId`, `resumeId`, `adminId`) must satisfy `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
5. All string fields enforce explicit `.size()` bounds and `savedToolIds` is strictly bounded to `<= 50` elements.
6. Timestamps `createdAt` (on create) and `updatedAt` (on create/update) must equal server `request.time`, and `createdAt` and `uid`/`ownerId` are immutable on update.
7. All write operations require `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read of User PII**: `GET /users/user123` with `auth: null`.
2. **Cross-User PII Read**: `GET /users/victimUid` as authenticated `attackerUid`.
3. **Shadow Role Injection on User Create**: `CREATE /users/u1` including ghost field `isAdmin: true`.
4. **Email Spoofing Admin Bypass**: `GET /users/victimUid` with `token.email == 'abhishekkryadav0595@gmail.com'` and `token.email_verified == false`.
5. **Identity Spoofing on Resume Create**: `CREATE /users/u1/resumes/r1` with `ownerId: 'u2'`.
6. **Orphaned Resume Create**: `CREATE /users/ghostUser/resumes/r1` when `/users/ghostUser` does not exist.
7. **ID Poisoning Attack**: `CREATE /users/u1/resumes/bad$id..with..spaces` or 200-char ID.
8. **Unbounded Array Denial of Wallet**: `UPDATE /users/u1` setting `savedToolIds` to 60 entries.
9. **Value Poisoning on Update**: `UPDATE /users/u1` setting `displayName: 12345` or 500-char string.
10. **Immutable Timestamp Tampering**: `UPDATE /users/u1/resumes/r1` modifying `createdAt` or `ownerId`.
11. **Client Timestamp Forgery**: `CREATE /users/u1` with client-forged `createdAt` != `request.time`.
12. **Admin Privilege Escalation**: `CREATE /admins/attackerUid` as a normal authenticated user.
