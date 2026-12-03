# PaceUp Firestore Security Specification

## Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`chapters`, `studyTasks`, `exams`, `practiceSessions`) is strictly private to the authenticated, verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. Every document ID (`userId`, `chapterId`, `taskId`, `examId`, `sessionId`) must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.
3. No document may contain undeclared shadow fields (`keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update).
4. `uid` and `createdAt` are immutable once written; `updatedAt` must equal `request.time`.
5. Bounded arrays (`defaultRevisionIntervals <= 10`, `unlockedBadges <= 30`, `preferredSubjects <= 12`, `topics <= 50`, `customIntervals <= 10`) prevent unbounded document growth.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/user1`.
2. Authenticated User B reading `/users/userA`.
3. Unverified email user writing `/users/userA`.
4. User A creating `/users/userA` with spoofed `uid: "userB"`.
5. User A creating `/users/userA` with shadow field `isAdmin: true`.
6. User A updating `/users/userA` attempting to mutate `createdAt` or `uid`.
7. User A writing `updatedAt` with a forged past timestamp instead of `request.time`.
8. User A creating a chapter with `id` containing slashes or 500-char payload (`id.size() > 128`).
9. User A setting `targetPercentage: 150` or `dailyStudyHours: 99`.
10. User A setting invalid `zone: "purple"` on a chapter.
11. User A listing `/users` collection without owning the path.
12. User A writing `topics` array exceeding 50 items or invalid element type.
