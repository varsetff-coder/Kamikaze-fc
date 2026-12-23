/**
 * Security Rules Test Plan for Kamikaze FC (KKFC 2026)
 * Documents assertions matching the 12 adversarial payloads in security_spec.md.
 * Run with @firebase/rules-unit-testing against a local Firestore emulator if desired.
 */
export const DIRTY_DOZEN_SECURITY_CASES = [
  { id: 1, name: 'Self-Admin Escalation on /players/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Self-Approval on /players/{uid} create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Status tampering on /players/{uid} update', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow field injection on /players/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unverified admin email spoofing on /matches', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Non-owner get on /playerPrivate/{otherUid}', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Non-admin list on /playerPrivate', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Orphaned RSVP under missing match parent', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Spoofed RSVP userId under other player slot', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Cross-thread read on /privateMessages', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Impersonated manager senderRole in /groupMessages', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Oversized doc ID or javascript: URL in /trainingVideos', expected: 'PERMISSION_DENIED' },
] as const;
