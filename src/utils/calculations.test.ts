import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDashboardStats,
  calculatePhaseProgress,
  filterTasks,
  getNextRecommendedAction,
  sortPriorities,
  validateImportPayload,
} from './calculations';
import { mergeScannedFilesIntoRegistry, parseGitHeadAndLog } from './localScanner';
import { generateAgentHandoffPrompt } from './handoffPrompt';
import type { Agent, ProjectFile, RoadmapPhase, Sprint, Task, TestRun } from '../types/project';

const sampleSprint: Sprint = {
  id: 's1',
  name: 'Sprint: H2-Prep',
  goalAr: 'تحسين الأداء والتحقق من الكاش',
  status: 'active',
  startDate: '2026-12-15',
  endDate: '2026-12-22',
  createdAt: '2026-12-15T00:00:00Z',
  updatedAt: '2026-12-15T00:00:00Z',
};

const makeTask = (overrides: Partial<Task>): Task => ({
  id: 't-1',
  title: 'Test Task',
  descriptionAr: 'وصف المهمة',
  status: 'todo',
  priority: 'medium',
  sprintId: 's1',
  createdAt: '2026-12-15T00:00:00Z',
  updatedAt: '2026-12-15T00:00:00Z',
  relatedFiles: [],
  dependencies: [],
  acceptanceCriteria: [],
  testResults: [],
  comments: [],
  sourceOfInfo: 'manual',
  verificationStatus: 'manual',
  labels: [],
  subtasks: [],
  isDeleted: false,
  ...overrides,
});

test('calculateDashboardStats computes real counts and progress excluding soft-deleted tasks', () => {
  const tasks: Task[] = [
    makeTask({ id: 't1', status: 'done' }),
    makeTask({ id: 't2', status: 'done' }),
    makeTask({ id: 't3', status: 'in_progress' }),
    makeTask({ id: 't4', status: 'blocked' }),
    makeTask({ id: 't5', status: 'todo', isDeleted: true }),
  ];
  const agents: Agent[] = [
    {
      id: 'a1',
      name: 'ChatGPT',
      roleAr: 'منسق',
      roleEn: 'Lead',
      provider: 'OpenAI',
      connectionStatus: 'unverified',
      reviewStatus: 'unverified',
      history: [],
    },
    {
      id: 'a2',
      name: 'Gemini',
      roleAr: 'تنفيذ',
      roleEn: 'Impl',
      provider: 'Google',
      connectionStatus: 'connected',
      reviewStatus: 'approved',
      history: [],
    },
  ];
  const tests: TestRun[] = [
    {
      id: 'tr1',
      name: 'Historical indicator',
      component: 'Indicators',
      category: 'indicator',
      status: 'passed',
      passedCount: 13,
      failedCount: 0,
      isHistorical: true,
    },
    {
      id: 'tr2',
      name: 'Fresh build check',
      component: 'Engine',
      category: 'build',
      status: 'passed',
      passedCount: 1,
      failedCount: 0,
      isHistorical: false,
    },
  ];

  const stats = calculateDashboardStats(tasks, [sampleSprint], agents, tests);
  assert.equal(stats.totalTasks, 4);
  assert.equal(stats.completedTasks, 2);
  assert.equal(stats.remainingTasks, 2);
  assert.equal(stats.blockedTasks, 1);
  assert.equal(stats.inProgressTasks, 1);
  assert.equal(stats.overallProgressPct, 50);
  assert.equal(stats.verifiedAgentsCount, 1);
  assert.equal(stats.totalAgentsCount, 2);
  assert.equal(stats.verifiedTestsCount, 1);
  assert.equal(stats.historicalTestsCount, 1);
  assert.equal(stats.activeSprint?.id, 's1');
});

test('calculateDashboardStats handles empty task list without NaN', () => {
  const stats = calculateDashboardStats([], [], [], []);
  assert.equal(stats.overallProgressPct, 0);
  assert.equal(stats.totalTasks, 0);
  assert.equal(stats.activeSprint, null);
});

test('calculatePhaseProgress computes milestone completion accurately', () => {
  const phase: RoadmapPhase = {
    id: 'p1',
    code: 'PHASE 1',
    titleAr: 'أداء الشارت',
    descriptionAr: 'تحسين',
    status: 'in_progress',
    order: 1,
    updatedAt: '2026-12-16T00:00:00Z',
    milestones: [
      { id: 'm1', titleAr: 'قياس الأداء', completed: true, verificationStatus: 'verified' },
      { id: 'm2', titleAr: 'إزالة التكرار', completed: false, verificationStatus: 'needs_verification' },
      { id: 'm3', titleAr: 'اختبار WebView2', completed: false, verificationStatus: 'needs_verification' },
    ],
  };
  const prog = calculatePhaseProgress(phase);
  assert.equal(prog.completed, 1);
  assert.equal(prog.total, 3);
  assert.equal(prog.pct, 33);
});

test('sortPriorities ranks critical & blocked above medium todo and excludes done', () => {
  const tasks = [
    makeTask({ id: 't-low', priority: 'low', status: 'todo' }),
    makeTask({ id: 't-done', priority: 'critical', status: 'done' }),
    makeTask({ id: 't-crit-block', priority: 'critical', status: 'blocked', nextAction: 'Unblock WebView2' }),
    makeTask({ id: 't-crit-todo', priority: 'critical', status: 'todo' }),
  ];
  const sorted = sortPriorities(tasks);
  assert.deepEqual(
    sorted.map((t) => t.id),
    ['t-crit-block', 't-crit-todo', 't-low'],
  );
  assert.match(getNextRecommendedAction(tasks, 'en'), /Unblock WebView2/);
});

test('filterTasks filters by priority, sprint, agent, status, and search query', () => {
  const tasks = [
    makeTask({
      id: 't1',
      title: 'Optimize chart.js',
      priority: 'critical',
      assignedAgentId: 'gemini',
      relatedFiles: ['app/chart.js'],
    }),
    makeTask({
      id: 't2',
      title: 'Verify cache',
      priority: 'high',
      assignedAgentId: 'chatgpt',
      status: 'review',
    }),
  ];

  assert.equal(filterTasks(tasks, { search: 'chart.js' }).length, 1);
  assert.equal(filterTasks(tasks, { priority: 'high', status: 'review' }).length, 1);
  assert.equal(filterTasks(tasks, { agentId: 'gemini' }).length, 1);
  assert.equal(filterTasks(tasks, { agentId: 'unassigned' }).length, 0);
});

test('validateImportPayload rejects invalid JSON shapes and accepts valid backup', () => {
  assert.equal(validateImportPayload(null).valid, false);
  assert.equal(validateImportPayload({ schemaVersion: 1 }).valid, false);
  const validPayload = {
    schemaVersion: 1,
    projectRoot: 'C:\\path',
    tasks: [],
    sprints: [],
    phases: [],
    files: [],
    agents: [],
    tests: [],
    decisions: [],
    notes: [],
    activities: [],
    syncQueue: [],
    syncMeta: { mode: 'local', cloudflareEndpointConfigured: false, gatewayConnected: false },
    historicalSnapshot: {
      asOfDate: '2026-12-14',
      importedSessions: 52,
      totalSessions: 130,
      candles: 202668,
      trades: 29102283,
      compressedSizeMb: 20.17,
      recordedPeriod: 'Sep 30 - Dec 10, 2026',
      contract: 'NQZ6',
      noteAr: '',
      noteEn: '',
    },
  };
  assert.equal(validateImportPayload(validPayload).valid, true);
});

test('parseGitHeadAndLog extracts branch, commit hash, and message from local .git files', () => {
  const parsed = parseGitHeadAndLog(
    'ref: refs/heads/feat/h2a-continuity\n',
    '0000000000000000000000000000000000000000 abc12345def67890123456789012345678901234 Dev <dev@example.com> 1797500000 +0000\tcommit: Fix chart.js frame throttling',
  );
  assert.equal(parsed.branch, 'feat/h2a-continuity');
  assert.equal(parsed.commitHash, 'abc12345');
  assert.equal(parsed.commitMessage, 'Fix chart.js frame throttling');
});

test('mergeScannedFilesIntoRegistry verifies existing refs, flags missing seeded files, and adds new discoveries', () => {
  const existing: ProjectFile[] = [
    {
      id: 'f1',
      name: 'chart.js',
      relativePath: 'app/chart.js',
      fullPath: 'C:\\Root\\app\\chart.js',
      folder: 'app',
      fileType: 'js',
      descriptionAr: 'Chart renderer',
      relatedTaskIds: ['t1'],
      verificationState: 'seeded_reference',
    },
    {
      id: 'f2',
      name: 'missing.cs',
      relativePath: 'missing.cs',
      fullPath: 'C:\\Root\\missing.cs',
      folder: 'root',
      fileType: 'cs',
      descriptionAr: 'Expected file',
      relatedTaskIds: [],
      verificationState: 'seeded_reference',
    },
  ];
  const merged = mergeScannedFilesIntoRegistry(
    existing,
    [
      {
        relativePath: 'app/chart.js',
        name: 'chart.js',
        sizeBytes: 4200,
        lastModified: '2026-12-17T10:00:00Z',
        previewSnippet: '// chart code',
      },
      {
        relativePath: 'NEXT-TASK.md',
        name: 'NEXT-TASK.md',
        sizeBytes: 1100,
        lastModified: '2026-12-17T11:00:00Z',
        previewSnippet: '# Next Task',
      },
    ],
    'C:\\Root',
    '2026-12-17T12:00:00Z',
    'browser_picker',
  );

  assert.equal(merged.files.find((f) => f.id === 'f1')?.verificationState, 'verified_by_gateway');
  assert.equal(merged.files.find((f) => f.id === 'f1')?.previewSnippet, '// chart code');
  assert.equal(merged.files.find((f) => f.id === 'f2')?.verificationState, 'missing');
  assert.equal(merged.addedCount, 1);
  assert.equal(merged.files.find((f) => f.relativePath === 'NEXT-TASK.md')?.verificationState, 'verified_by_gateway');
});

test('generateAgentHandoffPrompt includes task context, Windows path, open subtasks, and NQZ6 guardrails', () => {
  const prompt = generateAgentHandoffPrompt({
    task: makeTask({
      id: 'task-perf-1',
      title: 'تحسين أداء الشارت',
      titleEn: 'Optimize chart.js pan/zoom',
      relatedFiles: ['app/chart.js'],
      subtasks: [
        { id: 's1', title: 'Measure frame time', completed: false },
        { id: 's2', title: 'Keep indicators', completed: true },
      ],
    }),
    agent: {
      id: 'hydrogen-1',
      name: 'Hydrogen Agent 1',
      roleAr: 'منفذ',
      roleEn: 'Implementer',
      provider: 'Hydrogen',
      connectionStatus: 'unverified',
      reviewStatus: 'unverified',
      history: [],
    },
    files: [],
    projectRoot: 'C:\\Brain-Studio-Recovery',
    promptLang: 'en',
  });

  assert.match(prompt, /Hydrogen Agent 1/);
  assert.match(prompt, /C:\\Brain-Studio-Recovery\\app\\chart\.js/);
  assert.match(prompt, /Measure frame time/);
  assert.doesNotMatch(prompt, /Keep indicators/);
  assert.match(prompt, /NQZ6/);
});

