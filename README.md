# BRAIN Studio Control Center

A local-first, bilingual (**Arabic RTL default / English LTR**) project management control center built exclusively for the **BRAIN Studio** quantitative trading and backtesting project (NASDAQ NQ futures, order flow, market microstructure).

## Features Included

- **11 Dedicated Navigation Sections**:
  1. **Overview (نظرة عامة)** — Calculated project KPIs, embedded Sprint Board preview, current status, next recommended action, Dec 14 historical snapshot, file map, AI agents, recent activity, and roadmap timeline.
  2. **Sprint Board (لوحة السبرنتات)** — 6-column interactive Kanban (`Backlog`, `To Do`, `In Progress`, `Review`, `Done`, `Blocked`) with drag-and-drop, table view toggle, multi-filtering, sprint creation, and collaborative 3-column shareable board links via Firestore.
  3. **Tasks (المهام)** — Structured task registry distinguishing `Verified`, `Historical`, `Needs Verification`, `Manual`, and `Auto Discovered` states.
  4. **Roadmap (خارطة الطريق)** — Phases 0–4 (`Project Inventory`, `Chart Performance`, `Backtest Cache`, `H2-A Continuity`, `Further Validation`) with interactive milestone tracking and phase creation.
  5. **Files (الملفات)** — Project file explorer rooted at `C:\Users\YOSIF\Documents\ChatGPT\NT8 scalping brain\Brain-Studio-Recovery` distinguishing seeded references from unverified candidate documents.
  6. **AI Agents (الوكلاء)** — Tracks `ChatGPT`, `Gemini`, `Hydrogen Agent 1`, and `Hydrogen Agent 2` with honest `Unverified` connection status, manual task assignment, and task history.
  7. **Tests (الاختبارات)** — Separates historical test reports from verified execution receipts.
  8. **Decisions (القرارات)** — Architectural decisions, trading data rules (`NQZ6`, 40-tick empty range bars), and documentation notes.
  9. **Activity (سجل النشاط)** — Permanent chronological audit log with event type, agent, and date filters.
  10. **Data & Sync (البيانات والمزامنة)** — Local IndexedDB mode, Firebase Auth (Google Sign-In) + Firestore sync, Cloudflare Workers + D1 `SyncAdapter` architecture, JSON export/backup & validated restore.
  11. **Settings (الإعدادات)** — Arabic/English toggle, Windows Gateway adapter contracts, and the Simple Technical Glossary.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your desktop browser or Windows WebView2 container.

## Testing & Verification

```bash
# Run pure logic & calculation unit tests
npx --yes tsx --test src/utils/calculations.test.ts

# Run Firestore security rules invariant tests
npx --yes tsx --test firestore.rules.test.ts

# TypeScript check & production build
npm run lint
npm run build
```

## Latest Progress Record

- [Chart interaction rendering fix — 2026-12-19](docs/CHART-INTERACTION-RENDER-MODE-2026-12-19.md): root cause, implementation, verification evidence, owner acceptance, and follow-up.
- The dashboard applies this progress migration to existing IndexedDB workspaces as well as fresh seed data. It records the completed chart task, regression/build results, engineering decision, activity entry, and a follow-up performance-monitoring task in a separate planned Chart Performance Follow-up sprint.
