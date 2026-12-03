// Security verification specification for PaceUp Firestore Rules.
// Verifies that all Dirty Dozen adversarial payloads fail against firestore.rules.
export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated read on /users/u1', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user read by u2 on /users/u1', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email write on /users/u1', expected: 'PERMISSION_DENIED' },
  { name: 'Spoofed uid field on /users/u1', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection on create', expected: 'PERMISSION_DENIED' },
  { name: 'Immutable createdAt mutation on update', expected: 'PERMISSION_DENIED' },
  { name: 'Forged client timestamp on updatedAt', expected: 'PERMISSION_DENIED' },
  { name: 'Oversized/invalid document ID > 128 chars', expected: 'PERMISSION_DENIED' },
  { name: 'Out-of-bounds targetPercentage > 100', expected: 'PERMISSION_DENIED' },
  { name: 'Invalid zone enum value on chapter', expected: 'PERMISSION_DENIED' },
  { name: 'Blanket collection list on /users', expected: 'PERMISSION_DENIED' },
  { name: 'Unbounded topics array > 50 entries', expected: 'PERMISSION_DENIED' },
] as const;
