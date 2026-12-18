# Security Specification — BRAIN Studio Control Center

## 1. Data Invariants
1. All personal workspace collections (`/users/{userId}/...`) strictly require `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId`.
2. PII (`email`) is isolated under `/users/{userId}/private/info` and is readable/writable only by the owning verified user.
3. Every document write enforces `isValidId(id)` on path IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars), strict `hasAll` + `hasOnly` field allowlists on create, `affectedKeys().hasOnly(...)` on update, string `.size()` bounds, bounded list sizes, immutable `ownerId` / `createdAt`, and server timestamps (`request.time`).
4. Collaborative `/sharedBoards/{boardId}` allows `get` only to the owner or verified signed-in users when `shareEnabled == true`. `list` on `/sharedBoards` strictly requires `resource.data.ownerId == request.auth.uid`.
5. Updates to `/sharedBoards/{boardId}/tasks/{taskId}` use tiered identity logic: owner can update full mutable fields; verified collaborator on a shared board can only update `status`, `updatedBy`, and `updatedAt`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read/write to `/users/u1/tasks/t1` -> PERMISSION_DENIED.
2. Unverified email user (`email_verified: false`) attempting create on `/users/u1/tasks/t1` -> PERMISSION_DENIED.
3. Cross-tenant read/write (`uid: u2` accessing `/users/u1/tasks/t1`) -> PERMISSION_DENIED.
4. Identity spoofing (`uid: u1` creating task with `ownerId: "u2"`) -> PERMISSION_DENIED.
5. Shadow field injection (`isAdmin: true` or `ghostField: 1`) on task create -> PERMISSION_DENIED.
6. Client-forged timestamp (`createdAt: "2020-01-01T00:00:00Z"`) instead of `request.time` -> PERMISSION_DENIED.
7. Oversized ID poisoning (200-char taskId or invalid characters `../etc`) -> PERMISSION_DENIED.
8. Oversized payload (`title` > 200 chars or `relatedFiles` > 20 items) -> PERMISSION_DENIED.
9. Immutable field mutation (`ownerId` or `createdAt` changed on update) -> PERMISSION_DENIED.
10. Blanket list scrape on `/sharedBoards` without `ownerId == uid` filter -> PERMISSION_DENIED.
11. Collaborator attempting to edit `ownerId` or `title` on `/sharedBoards/{boardId}/tasks/{taskId}` -> PERMISSION_DENIED.
12. Collaborator accessing `/sharedBoards/{boardId}/tasks/{taskId}` when parent `shareEnabled == false` -> PERMISSION_DENIED.
