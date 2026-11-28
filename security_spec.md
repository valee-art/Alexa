# Security Specification — ALEXA FINANCE

## 1. Data Invariants
1. **Strict Ownership**: Every document inside `/users/{userId}/...` belongs exclusively to `userId` (`request.auth.uid == userId`) with a verified email (`request.auth.token.email_verified == true`). No cross-user reads or writes are permitted.
2. **PII Isolation**: User identity details (`name`, `email`, `avatarUrl`) are stored strictly in `/users/{userId}/private/profile`, readable and writable only by the owner.
3. **Immutable Ownership & Creation Timestamp**: `userId`, `id`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on both create and update.
4. **No Shadow Fields**: Every collection strictly enforces `keys().hasAll([...])` and `keys().hasOnly([...])` via `isValid[Entity]()` and `affectedKeys().hasOnly([...])` on update.
5. **Path Hardening & Size Bounds**: Every path ID matches `^[a-zA-Z0-9_\\-]+$` and `<= 128` chars. Every string field enforces `.size()` limits; arrays (`subcategories`, `contributions`) are strictly bounded (`<= 50` / `<= 100`).
6. **Zero Binary Blobs**: Attachments in Firestore store only `attachmentName` metadata (not large raw image/video data URLs).

## 2. The "Dirty Dozen" Payloads (All Must Yield PERMISSION_DENIED)
1. **Cross-User Transaction Read**: User B attempts `get` on `/users/userA/transactions/tx_1`.
2. **Unverified Email Write**: User A with `email_verified: false` attempts `create` on `/users/userA/wallets/wal_1`.
3. **Identity Spoofing**: User A creates `/users/userA/transactions/tx_2` with `userId: "userB"`.
4. **Shadow Field Injection**: User A creates `/users/userA/wallets/wal_2` including ghost field `isAdmin: true`.
5. **Path ID Poisoning**: User A writes to `/users/userA/wallets/../../other/doc` or a 300-char ID.
6. **Fake Client Timestamp**: User A creates a transaction with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
7. **Immutable `userId` Mutation**: User A updates `/users/userA/wallets/wal_1` changing `userId` to `"userB"`.
8. **Immutable `createdAt` Mutation**: User A updates `/users/userA/transactions/tx_1` changing `createdAt`.
9. **Oversized String Exhaustion**: User A creates `/users/userA/transactions/tx_3` with a 10,000-character `description`.
10. **Unbounded Array Attack**: User A creates `/users/userA/categories/cat_1` with 200 items in `subcategories`.
11. **Invalid Enum / Value Poisoning**: User A updates `/users/userA/transactions/tx_1` setting `type: "hacked_type"` or `amount: -50000`.
12. **Blanket List Query Scraping**: User B runs `list` on `/users/userA/transactions`.
