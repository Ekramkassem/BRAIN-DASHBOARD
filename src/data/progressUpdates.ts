import type { ProjectData, Task, TestRun } from '../types/project';

const RECORDED_AT = '2026-12-19T12:10:00+02:00';
const NOTE_ID = 'note-chart-interaction-render-mode-20261219';

/**
 * Idempotent seed/IndexedDB migration for the verified 2026-12-19 chart fix.
 * It runs for both first-time seed data and existing local workspaces.
 */
export function applyChartInteractionProgress(data: ProjectData): ProjectData {
  const chartTask: Task | undefined = data.tasks.find((task) => task.id === 'task-chart-perf-audit');
  const updatedTasks = chartTask
    ? data.tasks.map((task) =>
        task.id === 'task-chart-perf-audit'
          ? {
              ...task,
              status: 'done' as const,
              updatedAt: RECORDED_AT,
              verificationStatus: 'verified' as const,
              descriptionAr:
                'تم تحديد سبب اختفاء الرسومات أثناء السحب والتكبير وإصلاحه بإضافة أوضاع Fast / Adaptive / Always visible. أكد مالك المشروع أن مشكلة الشارت اتحلت.',
              technicalDetails:
                'Root cause: isPanning was unconditionally included in hideHeavy and gated MTF profiles, live L2 heatmap, deep-effort annotations, agreement/deferred callouts and automatic trade brackets. Added a persisted three-mode interaction renderer in app/chart.js, toolbar control in app/index.html, and wiring in app/app.js.',
              completionEvidence:
                'Owner confirmed the chart issue is resolved. Automated evidence: node --test test/*.test.cjs (171/171); npm run lint; npm run build; both C# Release projects built to isolated temporary output directories with 0 warnings/errors; live local HTTP check on port 4196 served updated HTML/JS.',
              nextAction: 'Keep the pan/zoom regression test in the full suite and monitor real WebView2 navigation with historical data.',
              testResults: [
                { name: 'Full JavaScript regression suite (171 tests)', status: 'passed' as const, isHistorical: false },
                { name: 'Chart navigation/rendering/MTF targeted suite (17 tests)', status: 'passed' as const, isHistorical: false },
                { name: 'Owner acceptance in running BRAIN Studio', status: 'passed' as const, isHistorical: false },
              ],
              subtasks: task.subtasks.map((subtask) => ({
                ...subtask,
                completed: ['st-2', 'st-3'].includes(subtask.id) ? true : subtask.completed,
              })),
              labels: [...new Set([...task.labels, 'Chart Interaction Mode', 'Regression Verified'])],
            }
          : task,
      )
    : data.tasks;

  const followUpId = 'task-chart-webview2-performance-watch';
  const followUp: Task = {
    id: followUpId,
    title: 'متابعة أداء الشارت على بيانات تاريخية فعلية',
    titleEn: 'Monitor chart performance on real historical workloads',
    descriptionAr:
      'متابعة سلاسة السحب والتكبير بعد الإصلاح على جلسات تاريخية كبيرة، وتسجيل أرقام الأداء قبل أي تحسين إضافي.',
    technicalDetails:
      'Collect repeatable WebView2 pan/zoom frame-time samples (p50/p95), dataset/session identity, enabled layers, and selected interaction mode. Do not change chart behavior unless a reproducible regression is found.',
    status: 'todo',
    priority: 'medium',
    sprintId: 'sprint-chart-perf-followup-20261226',
    createdAt: RECORDED_AT,
    updatedAt: RECORDED_AT,
    dueDate: '2026-12-26',
    relatedFiles: ['app/chart.js', 'test/chart-pan-rendering.test.cjs', 'test/chart-performance-budget.test.cjs'],
    dependencies: ['task-chart-perf-audit'],
    acceptanceCriteria: [
      'Record p50/p95 frame-time samples on a representative historical session.',
      'Record dataset, enabled layers, and interaction mode with each sample.',
      'Confirm no regression in pan/zoom responsiveness or missing chart layers.',
    ],
    testResults: [],
    comments: [],
    sourceOfInfo: 'Chart interaction rendering fix follow-up',
    verificationStatus: 'needs_verification',
    nextAction: 'Run a repeatable navigation sample with the normal historical dataset in WebView2.',
    labels: ['Performance', 'WebView2', 'Follow-up'],
    subtasks: [
      { id: 'st-chart-watch-1', title: 'Choose a representative historical session', completed: false },
      { id: 'st-chart-watch-2', title: 'Capture p50/p95 navigation frame times', completed: false },
      { id: 'st-chart-watch-3', title: 'Record results and compare against future runs', completed: false },
    ],
    estimatedHours: 2,
    isDeleted: false,
  };

  const tests: TestRun[] = [
    {
      id: 'test-chart-pan-full-20261219',
      name: 'Full JavaScript regression suite',
      component: 'BRAIN Studio chart and engine regression',
      category: 'regression',
      lastExecution: RECORDED_AT,
      status: 'passed',
      passedCount: 171,
      failedCount: 0,
      evidencePath: 'test/*.test.cjs',
      isHistorical: false,
      notes: 'Actual Windows run: node --test test/*.test.cjs. 171 passed, 0 failed, skipped or cancelled.',
    },
    {
      id: 'test-chart-pan-targeted-20261219',
      name: 'Chart pan/zoom, rendering and MTF targeted suite',
      component: 'app/chart.js',
      category: 'regression',
      lastExecution: RECORDED_AT,
      status: 'passed',
      passedCount: 17,
      failedCount: 0,
      evidencePath: 'test/chart-pan-rendering.test.cjs',
      isHistorical: false,
      notes: '17 targeted tests passed, including Fast/Adaptive/Always behavior, selected trade fill visibility, MTF gating and zoom navigation.',
    },
    {
      id: 'test-chart-js-quality-20261219',
      name: 'JavaScript lint and build checks',
      component: 'BRAIN Studio JavaScript',
      category: 'build',
      lastExecution: RECORDED_AT,
      status: 'passed',
      passedCount: 2,
      failedCount: 0,
      evidencePath: 'package.json',
      isHistorical: false,
      notes: 'npm run lint and npm run build both passed.',
    },
    {
      id: 'test-chart-csharp-release-20261219',
      name: 'C# Release builds',
      component: 'BrainStandaloneHost and BrainStudioApp',
      category: 'build',
      lastExecution: RECORDED_AT,
      status: 'passed',
      passedCount: 2,
      failedCount: 0,
      evidencePath: 'BrainStandaloneHost/BrainStandaloneHost.csproj; BrainDatabentoApp/BrainStudioApp.csproj',
      isHistorical: false,
      notes: 'Both Release builds passed with 0 warnings and 0 errors using isolated temporary output directories to avoid locking the running worker/app binaries.',
    },
    {
      id: 'test-dashboard-types-20261219',
      name: 'Dashboard TypeScript validation',
      component: 'BRAIN-DASHBOARD React app',
      category: 'build',
      lastExecution: RECORDED_AT,
      status: 'passed',
      passedCount: 1,
      failedCount: 0,
      evidencePath: 'src/App.tsx; src/data/progressUpdates.ts',
      isHistorical: false,
      notes: 'npm run lint (tsc --noEmit) passed after fixing literal test-status typing.',
    },
    {
      id: 'test-dashboard-production-build-20261219',
      name: 'Dashboard production build',
      component: 'BRAIN-DASHBOARD React app',
      category: 'build',
      lastExecution: RECORDED_AT,
      status: 'passed',
      passedCount: 1,
      failedCount: 0,
      evidencePath: 'vite.config.ts; src/App.tsx',
      isHistorical: false,
      notes: 'npm run build passed: 1,711 modules transformed. Vite emitted existing configLoader and large-chunk advisory warnings only.',
    },
  ];

  const decisionId = 'decision-chart-interaction-render-modes-20261219';
  const decisionExists = data.decisions.some((decision) => decision.id === decisionId);
  const noteExists = data.notes.some((existing) => existing.id === NOTE_ID);
  const note = {
    id: NOTE_ID,
    title: 'Chart interaction rendering fix — 2026-12-19',
    content:
      'Root cause: pan state unconditionally suppressed heavy chart layers and several annotation/profile render paths. Fix: persisted Fast, Adaptive (default), and Always visible modes; toolbar control; selected trade fill remains visible. Verification: 171/171 full JS tests, 17/17 targeted chart tests, JS lint/build, two C# Release builds (0 warnings/errors), and owner acceptance. No numeric before/after FPS claim was recorded. See docs/CHART-INTERACTION-RENDER-MODE-2026-12-19.md.',
    attachedFiles: [
      'app/chart.js',
      'app/app.js',
      'app/index.html',
      'test/chart-pan-rendering.test.cjs',
      'docs/CHART-INTERACTION-RENDER-MODE-2026-12-19.md',
    ],
    updatedAt: RECORDED_AT,
    verificationStatus: 'verified' as const,
  };

  const phaseUpdated = data.phases.map((phase) =>
    phase.id === 'phase-1'
      ? {
          ...phase,
          updatedAt: RECORDED_AT,
          milestones: phase.milestones.map((milestone) =>
            milestone.id === 'm-p1-2'
              ? { ...milestone, completed: true, verificationStatus: 'verified' as const, noteAr: 'تم تأكيد سبب اختفاء الطبقات أثناء pan وإصلاحه.' }
              : milestone.id === 'm-p1-3'
                ? { ...milestone, completed: true, verificationStatus: 'manual' as const, noteAr: 'أكد مالك المشروع أن الشارت أصبح يعمل بصورة صحيحة بعد الإصلاح.' }
                : milestone,
          ),
        }
      : phase,
  );

  const followUpSprint = {
    id: 'sprint-chart-perf-followup-20261226',
    name: 'Chart Performance Follow-up',
    goalAr: 'قياس ومراقبة سلاسة السحب والتكبير على بيانات تاريخية ممثلة داخل WebView2.',
    goalEn: 'Capture repeatable WebView2 pan/zoom frame-time samples on representative historical data.',
    status: 'planned' as const,
    startDate: '2026-12-20',
    endDate: '2026-12-26',
    createdAt: RECORDED_AT,
    updatedAt: RECORDED_AT,
  };
  const sprintExists = data.sprints.some((sprint) => sprint.id === followUpSprint.id);
  const newTask = !updatedTasks.some((task) => task.id === followUpId);
  const newTests = tests.filter((test) => !data.tests.some((existing) => existing.id === test.id));
  const activity = {
    id: 'activity-chart-interaction-fix-20261219',
    eventType: 'task_updated' as const,
    titleAr: 'اكتمل إصلاح اختفاء رسومات الشارت أثناء السحب والتكبير، واجتازت الاختبارات وأكد المالك الحل.',
    titleEn: 'Chart pan/zoom rendering fix completed; regression checks passed and owner confirmed resolution.',
    source: 'Windows project + automated regression suite',
    timestamp: RECORDED_AT,
    verificationState: 'verified' as const,
  };

  return {
    ...data,
    tasks: newTask ? [followUp, ...updatedTasks] : updatedTasks,
    sprints: sprintExists ? data.sprints : [followUpSprint, ...data.sprints],
    phases: phaseUpdated,
    tests: [...newTests, ...data.tests],
    decisions: decisionExists
      ? data.decisions
      : [
          {
            id: decisionId,
            title: 'Persisted chart interaction rendering modes',
            date: '2026-12-19',
            context: 'The unconditional pan-time suppression improved drawing cost but caused chart graphics to disappear during navigation.',
            finalDecision: 'Expose Fast, Adaptive (default), and Always visible modes. Persist the owner preference locally; retain the fast path while allowing users to keep annotations or all graphics visible.',
            reason: 'Balance navigation responsiveness with chart readability without removing indicators or signal layers.',
            impact: 'Adds a user-controlled rendering policy and explicit regression coverage. Adaptive is the default.',
            relatedTaskIds: ['task-chart-perf-audit', followUpId],
            relatedFiles: ['app/chart.js', 'app/app.js', 'app/index.html', 'test/chart-pan-rendering.test.cjs'],
            status: 'active' as const,
          },
          ...data.decisions,
        ],
    notes: noteExists ? data.notes : [note, ...data.notes],
    activities: data.activities.some((item) => item.id === activity.id)
      ? data.activities
      : [activity, ...data.activities],
    syncQueue: [
      ...data.syncQueue,
      ...(chartTask && !noteExists ? [{ id: 'sq-chart-progress-completed-task', entityType: 'task' as const, entityId: chartTask.id, operation: 'upsert' as const, queuedAt: RECORDED_AT, retries: 0 }] : []),
      ...(!sprintExists ? [{ id: 'sq-chart-progress-followup-sprint', entityType: 'sprint' as const, entityId: followUpSprint.id, operation: 'upsert' as const, queuedAt: RECORDED_AT, retries: 0 }] : []),
      ...(newTask ? [{ id: 'sq-chart-progress-task', entityType: 'task' as const, entityId: followUpId, operation: 'upsert' as const, queuedAt: RECORDED_AT, retries: 0 }] : []),
      ...newTests.map((test) => ({ id: `sq-${test.id}`, entityType: 'test' as const, entityId: test.id, operation: 'upsert' as const, queuedAt: RECORDED_AT, retries: 0 })),
      ...(!decisionExists ? [{ id: 'sq-chart-progress-decision', entityType: 'decision' as const, entityId: decisionId, operation: 'upsert' as const, queuedAt: RECORDED_AT, retries: 0 }] : []),
      ...(!noteExists ? [{ id: 'sq-chart-progress-note', entityType: 'note' as const, entityId: NOTE_ID, operation: 'upsert' as const, queuedAt: RECORDED_AT, retries: 0 }] : []),
    ],
  };
}
