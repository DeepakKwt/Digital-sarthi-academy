# Firestore Security Specification — Digital Sarthi Academy

## 1. Data Invariants
1. Default-deny catch-all (`match /{document=**}`) denies every read and write unless explicitly permitted.
2. Every PII-bearing booking (`/bookings/{bookingId}`) contains student `name`, `phone`, and `village`. Reads (`get` and `list`) are strictly restricted to verified staff admins (`isAdmin()`) or the authenticated verified creator (`ownerUid == request.auth.uid`).
3. Every booking created via Firestore MUST start with `status == 'new'`, `ownerUid == request.auth.uid`, valid `referenceId`, 10-digit Indian `phone`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
4. Once a booking reaches terminal status `'enrolled'`, non-admin updates are blocked; admins may correct state or record `syncedToSheetAt` while preserving immutable `ownerUid`, `referenceId`, and `createdAt`.
5. `/admins/{userId}` and `/settings/{settingId}` are strictly restricted to verified staff admins (`isAdmin()`), preventing self-assigned privilege escalation.

## 2. Adversarial "Dirty Dozen" Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated booking create**: `request.auth == null` writing to `/bookings/bk_1`.
2. **Unverified email write**: `request.auth.token.email_verified == false` writing to `/bookings/bk_2`.
3. **Identity spoofing**: User `uid_a` creating `/bookings/bk_3` with `ownerUid: "uid_b"`.
4. **Ghost/shadow field injection**: Payload adding `{ isAdmin: true }` or `{ discount: 999 }` beyond allowed `DemoBooking` keys.
5. **Status shortcutting on create**: Creating a booking with `status: "enrolled"` instead of `"new"`.
6. **Client-forged timestamp**: Creating `/bookings/bk_4` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
7. **PII blanket read / list**: Signed-in non-admin querying `/bookings` without `where('ownerUid', '==', uid)`.
8. **Cross-user booking read**: User `uid_a` attempting `get(/bookings/bk_owned_by_b)`.
9. **Oversized ID poisoning**: Writing to `/bookings/<150-char-invalid-id!@#>` violating `isValidId()`.
10. **Phone format poisoning**: Writing `phone: "12345"` or `phone: "=CMD()"` violating `^[6-9][0-9]{9}$`.
11. **Self-assigned admin escalation**: Signed-in non-admin creating `/admins/<ownUid>`.
12. **Settings tampering / Email spoofing**: Signed-in user with `email: "deepakkrkewat42@gmail.com"` and `email_verified: false` updating `/settings/sheets`.
