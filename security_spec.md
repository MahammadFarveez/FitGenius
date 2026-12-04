# FitGenius AI Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}/...` belongs exclusively to the verified Firebase user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. Every document's `uid` field must match `request.auth.uid` on create and remain immutable on update.
3. Timestamps (`createdAt`, `updatedAt`) are server-verified against `request.time`, and `createdAt` is immutable on update.
4. All path IDs (`userId`, `profileId`, `planId`, `logId`, `messageId`) must match `^[a-zA-Z0-9_-]+$` and be <= 128 characters.
5. Numeric boundaries prevent impossible values (e.g., `weightKg` between 20 and 350, `age` between 13 and 110, `heightCm` between 90 and 260).
6. List fields (`availableEquipment` <= 15, `days` <= 7, `completedExerciseIds` <= 100) have strict upper bounds.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read**: Unauthenticated GET to `/users/u1/profile/main`.
2. **Unverified email write**: Authenticated user with `email_verified: false` creating `/users/u1/profile/main`.
3. **Cross-user read**: User `u2` reading `/users/u1/progressLogs/log1`.
4. **Cross-user write / UID spoofing**: User `u2` creating `/users/u1/profile/main` with `uid: "u1"` or `uid: "u2"`.
5. **Shadow / ghost field injection**: Creating a `UserProfile` with an extra `isAdmin: true` field.
6. **Path ID poisoning**: Creating `/users/u1/workoutPlans/invalid..id!@#` with invalid characters.
7. **Timestamp forgery**: Creating a `ProgressEntry` with a backdated `createdAt` instead of `request.time`.
8. **Immutable field tampering**: Updating `UserProfile` and changing `createdAt` or `uid`.
9. **Array exhaustion**: Creating `WorkoutPlan` with 101 items in `completedExerciseIds`.
10. **String exhaustion**: Creating `ChatMessage` with `content` > 8000 characters.
11. **Type poisoning**: Updating `UserProfile.weightKg` with a string `"75kg"` instead of a number.
12. **Blanket collection scraping**: User `u2` issuing a `list` query on `/users/u1/chatMessages`.
