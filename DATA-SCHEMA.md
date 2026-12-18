# DATA-SCHEMA.md — BRAIN Studio Control Center

## 1. Local Storage Architecture (`src/storage/idb.ts`)
- **IndexedDB Database**: `brain_studio_control_center` (Schema `v1`, object store: `workspace`, key: `primary_project_data`).
- **LocalStorage Preferences**:
  - `bs_pref_language`: `'ar' | 'en'` (default `'ar'`)
  - `bs_pref_sidebar_collapsed`: `'true' | 'false'`
  - `bs_pref_board_view`: `'kanban' | 'table'`

## 2. Core Entities (`src/types/project.ts`)
- **`Task`**: `id`, `title`, `titleEn`, `descriptionAr`, `technicalDetails`, `status` (`backlog | todo | in_progress | review | done | blocked`), `priority` (`critical | high | medium | low`), `sprintId`, `assignedAgentId`, `dueDate`, `relatedFiles[]`, `dependencies[]`, `acceptanceCriteria[]`, `testResults[]`, `comments[]`, `completionEvidence`, `sourceOfInfo`, `verificationStatus` (`verified | historical | needs_verification | manual | discovered`), `subtasks[]`, `estimatedHours`, `actualHours`, `isDeleted`, `createdAt`, `updatedAt`.
- **`Sprint`**: `id`, `name`, `goalAr`, `goalEn`, `status` (`planned | active | completed`), `startDate`, `endDate`.
- **`RoadmapPhase`**: `id`, `code`, `titleAr`, `titleEn`, `descriptionAr`, `status` (`completed | in_progress | next | planned`), `order`, `milestones[]`.
- **`ProjectFile`**: `id`, `name`, `relativePath`, `fullPath`, `folder`, `fileType`, `descriptionAr`, `relatedTaskIds[]`, `verificationState` (`seeded_reference | candidate_unverified | verified_by_gateway | missing`), `gitStatus`, `lastModified`, `lastScanned`.
- **`Agent`**: `id`, `name`, `roleAr`, `roleEn`, `provider`, `connectionStatus` (`unverified | connected | offline`), `currentTaskId`, `assignedSprintId`, `lastActivity`, `lastResponse`, `reviewStatus`, `history[]`.
- **`TestRun`**: `id`, `name`, `component`, `category`, `status`, `isHistorical`, `lastExecution`, `durationMs`, `passedCount`, `failedCount`, `evidencePath`, `gitCommit`, `agentId`, `notes`.
- **`Decision` & `ProjectNote`**: Architectural decisions, data rules, and notes with attached local file references.
- **`ActivityEvent`**: Permanent chronological audit log.

## 3. Cloud Schema (`firebase-blueprint.json` & `firestore.rules`)
- `/users/{userId}`: Non-PII user profile.
- `/users/{userId}/private/{docId}`: Isolated PII (`email`).
- `/users/{userId}/{tasks|sprints|phases|files|agents|tests|decisions|activities}/{docId}`: Owner-only collections enforced via `request.auth.uid == userId && request.auth.token.email_verified == true`.
- `/sharedBoards/{boardId}` and `/sharedBoards/{boardId}/tasks/{taskId}`: Collaborative 3-column boards with tiered `affectedKeys().hasOnly(...)` rules.
