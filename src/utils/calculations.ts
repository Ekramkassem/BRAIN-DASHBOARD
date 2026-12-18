import type {
  Agent,
  ProjectData,
  RoadmapPhase,
  Sprint,
  Task,
  TaskPriority,
  TaskStatus,
} from '../types/project';

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  remainingTasks: number;
  blockedTasks: number;
  inProgressTasks: number;
  reviewTasks: number;
  overallProgressPct: number;
  activeSprint: Sprint | null;
  verifiedAgentsCount: number;
  totalAgentsCount: number;
  verifiedTestsCount: number;
  historicalTestsCount: number;
}

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const STATUS_URGENCY_WEIGHT: Record<TaskStatus, number> = {
  blocked: 5,
  in_progress: 4,
  review: 3,
  todo: 2,
  backlog: 1,
  done: 0,
};

export function calculateDashboardStats(
  tasks: Task[],
  sprints: Sprint[],
  agents: Agent[],
  tests: ProjectData['tests'],
): DashboardStats {
  const activeTasks = tasks.filter((t) => !t.isDeleted);
  const totalTasks = activeTasks.length;
  const completedTasks = activeTasks.filter((t) => t.status === 'done').length;
  const blockedTasks = activeTasks.filter((t) => t.status === 'blocked').length;
  const inProgressTasks = activeTasks.filter((t) => t.status === 'in_progress').length;
  const reviewTasks = activeTasks.filter((t) => t.status === 'review').length;
  const remainingTasks = Math.max(0, totalTasks - completedTasks);
  const overallProgressPct = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const activeSprint =
    sprints.find((s) => s.status === 'active') ??
    sprints.find((s) => s.status === 'planned') ??
    sprints[0] ??
    null;

  const verifiedAgentsCount = agents.filter((a) => a.connectionStatus === 'connected').length;
  const totalAgentsCount = agents.length;
  const verifiedTestsCount = tests.filter((t) => !t.isHistorical && t.status === 'passed').length;
  const historicalTestsCount = tests.filter((t) => t.isHistorical).length;

  return {
    totalTasks,
    completedTasks,
    remainingTasks,
    blockedTasks,
    inProgressTasks,
    reviewTasks,
    overallProgressPct,
    activeSprint,
    verifiedAgentsCount,
    totalAgentsCount,
    verifiedTestsCount,
    historicalTestsCount,
  };
}

export function calculatePhaseProgress(phase: RoadmapPhase): {
  completed: number;
  total: number;
  pct: number;
} {
  const total = phase.milestones.length;
  const completed = phase.milestones.filter((m) => m.completed).length;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, pct };
}

export function sortPriorities(tasks: Task[]): Task[] {
  return tasks
    .filter((t) => !t.isDeleted && t.status !== 'done')
    .slice()
    .sort((a, b) => {
      const pDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      if (pDiff !== 0) return pDiff;
      const sDiff = STATUS_URGENCY_WEIGHT[b.status] - STATUS_URGENCY_WEIGHT[a.status];
      if (sDiff !== 0) return sDiff;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}

export function getNextRecommendedAction(tasks: Task[], lang: 'ar' | 'en'): string {
  const active = tasks.filter((t) => !t.isDeleted && t.status !== 'done');
  if (active.length === 0) {
    return lang === 'ar'
      ? 'جميع المهام الحالية مكتملة — يمكن إنشاء سبرنت جديد أو تشغيل اختبارات الانحدار.'
      : 'All active tasks are complete — schedule a new sprint or run regression verification.';
  }

  const prioritized = sortPriorities(active);
  const top = prioritized[0];
  if (top.nextAction && top.nextAction.trim().length > 0) {
    return `${top.title}: ${top.nextAction}`;
  }
  return lang === 'ar'
    ? `التركيز على "${top.title}" (${top.priority === 'critical' ? 'أولوية قصوى' : 'أولوية عالية'})`
    : `Focus on "${top.titleEn || top.title}"`;
}

export interface TaskFilterOptions {
  search?: string;
  priority?: TaskPriority | 'all';
  sprintId?: string | 'all';
  agentId?: string | 'all';
  status?: TaskStatus | 'all';
  verification?: Task['verificationStatus'] | 'all';
}

export function filterTasks(tasks: Task[], filters: TaskFilterOptions): Task[] {
  const q = (filters.search ?? '').trim().toLowerCase();
  return tasks.filter((task) => {
    if (task.isDeleted) return false;
    if (filters.priority && filters.priority !== 'all' && task.priority !== filters.priority) {
      return false;
    }
    if (filters.sprintId && filters.sprintId !== 'all' && task.sprintId !== filters.sprintId) {
      return false;
    }
    if (filters.agentId && filters.agentId !== 'all') {
      if (filters.agentId === 'unassigned') {
        if (task.assignedAgentId) return false;
      } else if (task.assignedAgentId !== filters.agentId) {
        return false;
      }
    }
    if (filters.status && filters.status !== 'all' && task.status !== filters.status) {
      return false;
    }
    if (
      filters.verification &&
      filters.verification !== 'all' &&
      task.verificationStatus !== filters.verification
    ) {
      return false;
    }
    if (q.length > 0) {
      const haystack = [
        task.id,
        task.title,
        task.titleEn ?? '',
        task.descriptionAr,
        task.technicalDetails ?? '',
        ...task.relatedFiles,
        ...task.labels,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function clampStr(val: string | undefined, maxLen: number): string {
  if (!val) return '';
  return val.trim().slice(0, maxLen);
}

export function sanitizeId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
}

export function validateImportPayload(raw: unknown): {
  valid: boolean;
  error?: string;
  data?: ProjectData;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Payload is not a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.schemaVersion !== 'number') {
    return { valid: false, error: 'Missing numeric schemaVersion.' };
  }
  if (!Array.isArray(obj.tasks) || !Array.isArray(obj.sprints) || !Array.isArray(obj.phases)) {
    return { valid: false, error: 'Backup must include tasks, sprints, and phases arrays.' };
  }
  if (!Array.isArray(obj.files) || !Array.isArray(obj.agents) || !Array.isArray(obj.tests)) {
    return { valid: false, error: 'Backup must include files, agents, and tests arrays.' };
  }
  if (!Array.isArray(obj.decisions) || !Array.isArray(obj.activities)) {
    return { valid: false, error: 'Backup must include decisions and activities arrays.' };
  }
  return { valid: true, data: obj as unknown as ProjectData };
}
