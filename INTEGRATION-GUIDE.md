# INTEGRATION-GUIDE.md — Local Windows Gateway & Cloud Sync

## 1. What Works Out of the Box
- **Local-First Persistence**: All tasks, sprints, phases, decisions, tests, agents, and activity logs persist automatically in IndexedDB across browser reloads and offline sessions.
- **Browser Folder Picker (`Scan Folder`)**: Directly scan your local `Brain-Studio-Recovery` folder in Edge/Chrome/WebView2 (`showDirectoryPicker` or `<input webkitdirectory>` fallback) to verify seeded files, candidate `.md` docs, `.git/HEAD` checkpoints, and read-only file previews with zero extra scripts.
- **Firebase Auth & Cloud Sync**: Google Sign-In (`signInWithPopup`), debounced Auto-Sync for workspace edits, manual Push/Pull, and shareable Firestore sprint boards (`?share=<boardId>`).
- **Backup & Restore**: Full JSON export and schema-validated import.

## 2. Running the Included Read-Only Windows Gateway (`scripts/brain-windows-gateway.mjs`)
For live `git status`, commit checkpoints, and continuous folder scanning over HTTP (`http://127.0.0.1:4190`), run the included zero-dependency Node.js (>=18) read-only Gateway on your Windows PC:

```powershell
$env:BRAIN_PROJECT_ROOT="C:\Users\YOSIF\Documents\ChatGPT\NT8 scalping brain\Brain-Studio-Recovery"
node scripts/brain-windows-gateway.mjs
```

Then configure/test the Gateway URL inside **Settings → Local Windows Gateway** or click **Scan via Gateway** in **Files**. All 6 typed contracts in `src/integrations/windowsGateway.ts` remain strictly read-only/receipt-based:

1. **`LocalProjectScannerAdapter`** (`GET /gateway/v1/project/scan?root=...`) — Scans `Brain-Studio-Recovery` and verifies candidate `.md` docs.
2. **`GitStatusAdapter`** (`GET /gateway/v1/git/status?root=...`) — Returns current branch, verified latest Git commit hash/message, and uncommitted file list.
3. **`FileMetadataReaderAdapter`** (`GET /gateway/v1/files/metadata?path=...` & `GET /gateway/v1/files/preview?path=...`) — Reads file existence, byte size, modified timestamps, and read-only text previews.
4. **`TestExecutionAdapter`** (`GET /gateway/v1/tests/receipts`) — Receives verified execution receipts.
5. **`AgentStatusAdapter`** (`GET /gateway/v1/agents/status`) — Polls live agent worker availability.
6. **`CloudSyncGatewayAdapter`** (`GET /gateway/v1/health`) — Checks Gateway availability and optional cloud bridge health.

## 3. What Awaits Cloudflare Workers + D1 Configuration
- `src/sync/syncAdapter.ts` defines the provider-independent `SyncAdapter` interface and `CloudflareD1SyncAdapter` stub.
- To enable Cloudflare sync later:
  1. Deploy a Worker endpoint backed by Cloudflare D1 matching the `ProjectData` schema.
  2. Configure authentication via server-side/Gateway Bearer token (never embed secrets in client bundles).
  3. Pass the verified HTTPS Worker URL to `CloudflareD1SyncAdapter`.
