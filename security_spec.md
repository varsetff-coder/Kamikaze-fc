# Kamikaze FC (KKFC 2026) Security Specification

## 1. Data Invariants
1. **Default Deny:** Any path not explicitly matched is denied for both read and write.
2. **Verified Admin Bootstrap:** Only verified `amd968674@gmail.com` or an explicitly registered `/admins/{uid}` record has manager privileges. Unverified emails (`email_verified == false`) are rejected.
3. **No Self-Approval / No Privilege Escalation:** New player documents in `/players/{uid}` must have `role == 'player'`, `status == 'pending'`, and `id == request.auth.uid`. Players can never update `status`, `role`, `id`, or `joinedAt`.
4. **PII Isolation:** Player `email` and `phone` live exclusively in `/playerPrivate/{uid}`. Only the owner (`uid == request.auth.uid`) or an admin may read or write a `/playerPrivate/{uid}` record.
5. **Approved-Only Club Access:** Pending or rejected players cannot read or write matches, RSVPs, formations, rules, training videos, group chat, or other players' profiles.
6. **Master Gate on RSVPs:** An RSVP at `/matches/{matchId}/rsvps/{uid}` cannot be created unless the parent `/matches/{matchId}` document exists.
7. **Thread Isolation on Private Chat:** A player may only list/read/create private messages where `playerId == request.auth.uid`, and can only toggle `readByPlayer`. Manager can read/write all threads and only toggle `readByManager`.
8. **Immutable Audit Fields & Server Timestamps:** `createdAt`, `joinedAt`, `senderId`, `playerId`, `id`, `uid` cannot change on update, and timestamps must equal `request.time`.
9. **Path & Value Hardening:** All document IDs are validated with `isValidId()`, all strings enforce `.size()` bounds, all enums are allowlisted, and arrays (`slots`) are bounded (`<= 11`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Self-Admin Escalation:** Player creates `/players/{uid}` with `role: "manager"`.
2. **Self-Approval Bypass:** Player creates `/players/{uid}` with `status: "approved"`.
3. **Status Tampering on Update:** Pending player updates `/players/{uid}` with `{ status: "approved" }`.
4. **Shadow Field Injection:** Player updates `/players/{uid}` with `{ name: "Ali", isVerified: true }`.
5. **Email Spoofing Attack:** Unverified token (`email: "amd968674@gmail.com", email_verified: false`) attempts admin write to `/matches/m1`.
6. **PII Leak (Read Other Phone):** Approved player attempts `get` on `/playerPrivate/{otherUid}`.
7. **PII Scraping (List All):** Approved player attempts `list` on `/playerPrivate`.
8. **Orphaned RSVP:** Player creates `/matches/nonexistent-match/rsvps/{uid}`.
9. **Spoofed RSVP Owner:** Player writes `/matches/m1/rsvps/{otherUid}` with `userId: otherUid`.
10. **Cross-Thread Private Chat Read:** Player queries `/privateMessages` without filtering to `playerId == uid` or reads another player's message.
11. **Impersonated Group Message:** Player creates `/groupMessages/g1` with `senderRole: "manager"` or `senderId: otherUid`.
12. **Oversized ID / Value Poisoning:** Attacker writes `/trainingVideos/{200-char-id}` or `url: "javascript:alert(1)"` or `text` > 500 chars in `/groupMessages`.
