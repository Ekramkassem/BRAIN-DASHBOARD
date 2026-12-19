import type { ProjectData, SyncQueueItem, Task } from '../types/project';
import { applyChartInteractionProgress } from './progressUpdates';

const AT = '2026-12-19T15:20:39+02:00';
const NOTE = 'note-release-readiness-20261219';
const SNAPSHOT_AT = '2026-12-19T15:09:00+02:00';
const CHART_NOTE = 'note-chart-interaction-render-mode-20261219';
const BENCHMARK = 'task-chart-webview2-performance-watch';
const FOLLOWUP_SPRINT = 'sprint-chart-perf-followup-20261226';
const TARGET_SPRINT = 'sprint-h2-prep';
export const RELEASE_SNAPSHOT = { date: '2026-12-19', remote: 'f3c7e7e', local: '202001e', localCommits: 47, modified: 16 };

export const RELEASE_STAGES = [
  { id: 'R01', ar: 'نقطة استرجاع', en: 'Recovery checkpoint', taskIds: ['task-release-r01'] },
  { id: 'R02', ar: 'فرز التغييرات', en: 'Triage changes', taskIds: ['task-release-r02'] },
  { id: 'R03', ar: 'حفظ إصلاح الشارت', en: 'Package chart fix', taskIds: ['task-release-r03'] },
  { id: 'R04', ar: 'ComboLab والكاش', en: 'ComboLab and cache', taskIds: ['task-release-r04', 'task-cache-verify'] },
  { id: 'R05', ar: 'البيانات وتطابق NT8', en: 'Data and NT8 parity', taskIds: ['task-release-r05', 'task-h2a-spec-verify'] },
  { id: 'R06', ar: 'مرشّح الإصدار', en: 'Release candidate', taskIds: ['task-release-r06'] },
  { id: 'R07', ar: 'المراجعة والنشر', en: 'Review and release', taskIds: ['task-release-r07'] },
];

type Spec = [id: string, ar: string, en: string, detailsAr: string, evidenceEn: string, dependencies: string[]];
const specs: Spec[] = [
  ['r01', 'ثبّت نقطة استرجاع للنسخة الشغّالة', 'Preserve the running workspace', 'احفظ نسخة أمان محلية وسجّل الـSHA وقائمة التغييرات من غير ما تغيّر نسخة التشغيل.', 'Recovery manifest and verified backup; no reset, stash, or clean in the active workspace.', []],
  ['r02', 'افرز الـ47 كومِت والشغل غير المحفوظ', 'Classify local commits and working changes', 'لكل كومِت ولكل حزمة ملفات: يدخل، يتأجّل، يتفصل، أو تشخيص فقط. راجع الاعتماديات والتعديلات المشتركة.', 'Every commit and uncommitted group has a disposition, dependency and evidence.', ['task-release-r01']],
  ['r03', 'احفظ إصلاح الشارت لوحده', 'Commit the accepted chart fix separately', 'اعزل الإصلاح والإعدادات والاختبارات الموجودة عن ComboLab والكاش. قبول الشارت اتسجّل؛ مفيش قياس أو اختبارات شارت جديدة مطلوبة.', 'Focused chart commit with existing coverage and owner acceptance; no additional benchmark.', ['task-release-r02']],
  ['r04', 'اقفل تكامل ComboLab وCSV', 'Verify the ComboLab and CSV integration', 'اتأكد من عدد الصفقات والأعمدة والتوقيت ومصدر المحرك، وراجع تداخل R3 من غير ما ترجع إصلاح الشارت. اختبار الكاش له مهمة منفصلة موجودة بالفعل.', 'CSV round trip and engine provenance verified; chart changes preserved and cache tracked independently.', ['task-release-r02', 'task-release-r03', 'task-cache-verify']],
  ['r05', 'اثبت مطابقة C# مع NinjaTrader الحقيقي', 'Prove C# parity against real NinjaTrader data', 'ثبّت العقد والجلسات والمنطقة الزمنية والـWarmup، وافحص الفجوات. قارن تصدير NT8 الحقيقي بار ببار؛ مفيش تحويل صامت لـJS.', 'Real bar-by-bar NT8 comparison, data coverage and explicit C#-only research gate; synthetic tests alone are insufficient.', ['task-release-r01', 'task-h2a-spec-verify']],
  ['r06', 'ابنِ مرشّح الإصدار من نسخة نظيفة', 'Build and check the release candidate', 'اربط الاختبارات المسجلة بالـSHA المرشّح، وابنِ Windows وC# في مخرجات معزولة. لو مطابقة NT8 لسه مفتوحة، اعرض إصدار التطبيق على إنه غير معتمد للأبحاث.', 'One candidate SHA and build record, tests for in-scope functionality, and explicit research-readiness label.', ['task-release-r03', 'task-release-r04']],
  ['r07', 'راجع واطلب اعتماد النشر', 'Review and approve publication', 'راجع المحتوى واللي خارج النطاق، وبعد موافقة النشر ارفع واثبت إن الـSHA المنشور يطابق بناء المرشّح. دوّن طريقة الرجوع.', 'Approved publication, matching build and commit SHA, release notes, and a rollback reference.', ['task-release-r06']],
];

const releaseTasks = specs.map(([id, title, titleEn, descriptionAr, evidence, dependencies]): Task => ({
  id: 'task-release-' + id, title, titleEn, descriptionAr, status: id === 'r01' ? 'todo' : 'backlog',
  priority: id === 'r01' || id === 'r02' ? 'critical' : 'high',
  sprintId: TARGET_SPRINT, createdAt: AT, updatedAt: AT, relatedFiles: [], dependencies,
  acceptanceCriteria: [evidence], testResults: [], comments: [], sourceOfInfo: 'BRAIN Studio release plan · 2026-12-19',
  verificationStatus: 'needs_verification', labels: ['Release', id.toUpperCase()], subtasks: [], isDeleted: false,
}));

export function filterReleaseTasks(data: ProjectData, filter: 'all' | 'open' | 'closed'): Task[] {
  const ids = new Set([BENCHMARK, 'task-chart-perf-audit', ...RELEASE_STAGES.flatMap(stage => stage.taskIds)]);
  return data.tasks.filter(t => !t.isDeleted && ids.has(t.id) && (filter === 'all' || (t.status === 'done') === (filter === 'closed')));
}

const isLater = (date: string) => Date.parse(date) > Date.parse(AT);

/** One-time merge for both fresh and already migrated workspaces. Never rewrites user edits on later boots. */
export function applyReleaseProgress(input: ProjectData): ProjectData {
  if (input.notes.some(n => n.id === NOTE)) return input;
  const data = input.notes.some(n => n.id === CHART_NOTE) ? input : applyChartInteractionProgress(input);
  const pending: SyncQueueItem[] = [];
  const queue = (entityType: SyncQueueItem['entityType'], entityId: string) => {
    if (data.syncQueue.some(t => t.entityType === entityType && t.entityId === entityId)) return;
    pending.push({ id: 'sq-release-20261219-' + entityId, entityType, entityId, operation: 'upsert', queuedAt: AT, retries: 0 });
  };
  let benchmarkClosed = false;
  const tasks = data.tasks.map((task): Task => {
    if (task.isDeleted || isLater(task.updatedAt)) return task;
    if (task.id === BENCHMARK) {
      if (task.status === 'done') return task;
      benchmarkClosed = true;
      queue('task', task.id);
      return { ...task, status: 'done', title: 'قياس زمن الشارت · مقفول بقرار المالك', titleEn: 'Chart benchmark · waived by owner',
        descriptionAr: 'سرعة الشارت مرضية بالنسبة للمالك. اتقفل بند القياس من غير اختبارات أو مقارنة رقمية جديدة.',
        technicalDetails: 'No new p50/p95 measurements requested. The owner accepted the current responsiveness.',
        dueDate: undefined, updatedAt: AT, verificationStatus: 'manual',
        nextAction: undefined, completionEvidence: 'Owner accepted the current chart speed. Benchmark not run; not a release gate.' };
    }
    if (task.id === 'task-chart-perf-audit' && task.status === 'done') {
      queue('task', task.id);
      return { ...task, updatedAt: AT, nextAction: 'Include the accepted fix in the release candidate. No additional chart tests or benchmark requested.' };
    }
    return task;
  });
  const fallbackSprint = data.sprints.some(s => s.id === TARGET_SPRINT) ? TARGET_SPRINT : data.sprints.find(s => s.status === 'active')?.id ?? data.sprints[0]?.id ?? 'unassigned';
  for (const task of releaseTasks) {
    if (tasks.some(t => t.id === task.id)) continue;
    tasks.push({ ...task, sprintId: fallbackSprint });
    queue('task', task.id);
  }
  const sprints = data.sprints.map(sprint => {
    if (!benchmarkClosed || sprint.id !== FOLLOWUP_SPRINT || isLater(sprint.updatedAt) ||
        tasks.some(t => t.sprintId === sprint.id && !t.isDeleted && t.status !== 'done')) return sprint;
    queue('sprint', sprint.id);
    return { ...sprint, status: 'completed' as const, updatedAt: AT,
      name: 'Chart Benchmark — Waived', goalAr: 'اتقفل بقرار المالك؛ لم يُجرَ قياس رقمي.',
      goalEn: 'Closed by owner decision; no numeric benchmark run.' };
  });
  const phases = data.phases.map(phase => {
    if (!benchmarkClosed || phase.id !== 'phase-1' || isLater(phase.updatedAt)) return phase;
    const milestones = phase.milestones.map(m => m.id === 'm-p1-1' ? {
      ...m, titleAr: 'قياس خط الأساس · اتلغى بطلب المالك', titleEn: 'Baseline benchmark · waived by owner',
      completed: true, verificationStatus: 'manual' as const, noteAr: 'القياس لم يُنفّذ. قبول الشارت متسجل، ونشر الإصلاح بند منفصل.',
    } : m);
    queue('phase', phase.id);
    return { ...phase, updatedAt: AT, milestones, status: milestones.every(m => m.completed) ? 'completed' as const : phase.status };
  });
  queue('note', NOTE);
  const eventId = 'activity-release-readiness-20261219';
  const addActivity = !data.activities.some(a => a.id === eventId);
  if (addActivity) queue('activity', eventId);
  return {
    ...data, tasks, sprints, phases, syncQueue: [...data.syncQueue, ...pending],
    syncMeta: data.syncMeta.lastGitCheckpoint && (data.syncMeta.lastGitCheckpoint.verificationStatus === 'verified' ||
      Date.parse(data.syncMeta.lastGitCheckpoint.recordedAt) >= Date.parse(SNAPSHOT_AT))
      ? data.syncMeta
      : {
          ...data.syncMeta,
          lastGitCheckpoint: {
            label: 'Local main · 202001e',
            commitHash: RELEASE_SNAPSHOT.local,
            recordedAt: SNAPSHOT_AT,
            verificationStatus: 'verified',
          },
        },
    notes: [{ id: NOTE, title: 'BRAIN Studio release readiness · 2026-12-19', updatedAt: AT, verificationStatus: 'manual',
      attachedFiles: ['docs/RELEASE-READINESS-2026-12-19.md'],
      content: 'Published source f3c7e7e, local 202001e (+47 commits), and 16 modified tracked files at the Dec 19 check. Chart accepted locally; numeric benchmark waived, not run. Preserve and triage before packaging. Real NT8 parity remains open.' },
      ...data.notes],
    activities: addActivity ? [{ id: eventId, eventType: 'task_updated', timestamp: AT, verificationState: 'manual',
      source: 'Owner decision + verified Git baseline',
      titleAr: 'الشارت متقبّل وقياسه مش شرط للإصدار. المرحلة الجاية حفظ وفرز النسخة الحالية.',
      titleEn: 'Chart accepted and benchmark waived. Next: preserve and triage the current workspace.' }, ...data.activities] : data.activities,
  };
}
