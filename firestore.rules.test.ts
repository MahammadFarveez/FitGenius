/**
 * Security Rules Payload Specification Tests (Phase 0 TDD)
 * Validates the Dirty Dozen invariants for FitGenius AI Firestore rules.
 * Run against Firebase Rules Emulator when available.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile read',
    collectionPath: 'users/u1/profile/main',
    operation: 'get',
    authUid: null,
    emailVerified: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email profile create',
    collectionPath: 'users/u1/profile/main',
    operation: 'create',
    authUid: 'u1',
    emailVerified: false,
    payload: { uid: 'u1', name: 'Alex' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user progress log read',
    collectionPath: 'users/u1/progressLogs/log1',
    operation: 'get',
    authUid: 'u2',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'UID spoofing on profile create',
    collectionPath: 'users/u1/profile/main',
    operation: 'create',
    authUid: 'u2',
    emailVerified: true,
    payload: { uid: 'u1', name: 'Spoofer' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field isAdmin injection',
    collectionPath: 'users/u1/profile/main',
    operation: 'create',
    authUid: 'u1',
    emailVerified: true,
    payload: { uid: 'u1', name: 'Alex', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Path ID poisoning on workout plan',
    collectionPath: 'users/u1/workoutPlans/bad..id!',
    operation: 'create',
    authUid: 'u1',
    emailVerified: true,
    payload: { id: 'bad..id!', uid: 'u1', title: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client-forged createdAt timestamp',
    collectionPath: 'users/u1/progressLogs/log1',
    operation: 'create',
    authUid: 'u1',
    emailVerified: true,
    payload: { id: 'log1', uid: 'u1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable createdAt tampering on update',
    collectionPath: 'users/u1/profile/main',
    operation: 'update',
    authUid: 'u1',
    emailVerified: true,
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Array size exhaustion on completedExerciseIds',
    collectionPath: 'users/u1/workoutPlans/plan1',
    operation: 'update',
    authUid: 'u1',
    emailVerified: true,
    payload: { completedExerciseIds: Array.from({ length: 101 }, (_, i) => `ex_${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'String size exhaustion on chat content',
    collectionPath: 'users/u1/chatMessages/msg1',
    operation: 'create',
    authUid: 'u1',
    emailVerified: true,
    payload: { id: 'msg1', uid: 'u1', role: 'user', content: 'a'.repeat(8001) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Type poisoning on weightKg',
    collectionPath: 'users/u1/profile/main',
    operation: 'update',
    authUid: 'u1',
    emailVerified: true,
    payload: { weightKg: '75kg' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-user chat list scraping',
    collectionPath: 'users/u1/chatMessages',
    operation: 'list',
    authUid: 'u2',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
