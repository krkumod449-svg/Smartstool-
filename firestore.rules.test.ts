/**
 * Security Rules Verification Spec for All-in-One Smart Tools
 * Documents the 12 Dirty Dozen denial scenarios enforced by firestore.rules.
 */
export interface DirtyDozenScenario {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
  reason: string;
}

export const DIRTY_DOZEN_SCENARIOS: DirtyDozenScenario[] = [
  {
    id: 1,
    name: 'Unauthenticated Read of User PII',
    operation: 'get',
    path: '/users/user123',
    expected: 'PERMISSION_DENIED',
    reason: 'Requires authenticated owner or verified admin.',
  },
  {
    id: 2,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/victimUid',
    expected: 'PERMISSION_DENIED',
    reason: 'PII isolation forbids non-owners from reading another user profile.',
  },
  {
    id: 3,
    name: 'Shadow Role Injection on User Create',
    operation: 'create',
    path: '/users/u1',
    expected: 'PERMISSION_DENIED',
    reason: 'keys().hasOnly() rejects undeclared ghost fields like isAdmin or role.',
  },
  {
    id: 4,
    name: 'Email Spoofing Admin Bypass',
    operation: 'get',
    path: '/users/victimUid',
    expected: 'PERMISSION_DENIED',
    reason: 'isAdmin() requires request.auth.token.email_verified == true.',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Resume Create',
    operation: 'create',
    path: '/users/u1/resumes/r1',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidSavedResume() mandates ownerId == request.auth.uid.',
  },
  {
    id: 6,
    name: 'Orphaned Resume Create',
    operation: 'create',
    path: '/users/ghostUser/resumes/r1',
    expected: 'PERMISSION_DENIED',
    reason: 'Master Gate requires parent /users/{userId} to exist.',
  },
  {
    id: 7,
    name: 'ID Poisoning Attack',
    operation: 'create',
    path: '/users/u1/resumes/invalid$id',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidId() restricts IDs to ^[a-zA-Z0-9_\\-]+$ and <= 128 chars.',
  },
  {
    id: 8,
    name: 'Unbounded Array Denial of Wallet',
    operation: 'update',
    path: '/users/u1',
    expected: 'PERMISSION_DENIED',
    reason: 'savedToolIds.size() <= 50 is strictly enforced.',
  },
  {
    id: 9,
    name: 'Value Poisoning on Update',
    operation: 'update',
    path: '/users/u1',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidUserProfile() runs on every update to reject invalid types or oversized strings.',
  },
  {
    id: 10,
    name: 'Immutable Field Tampering',
    operation: 'update',
    path: '/users/u1/resumes/r1',
    expected: 'PERMISSION_DENIED',
    reason: 'affectedKeys().hasOnly() and immutability checks block changing createdAt or ownerId.',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/users/u1',
    expected: 'PERMISSION_DENIED',
    reason: 'Temporal integrity requires createdAt == request.time and updatedAt == request.time.',
  },
  {
    id: 12,
    name: 'Admin Privilege Escalation',
    operation: 'create',
    path: '/admins/attackerUid',
    expected: 'PERMISSION_DENIED',
    reason: '/admins collection denies all client write operations.',
  },
];
