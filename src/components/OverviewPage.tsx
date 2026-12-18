import { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowUpRight,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Code2,
  FileText,
  FlaskConical,
  Folder,
  FolderOpen,
  GitCommitHorizontal,
  Layers,
  Maximize2,
  Pencil,
  Plus,
  Share2,
  ShieldAlert,
  Sparkles,
  Square,
  Target,
} from 'lucide-react';
import type {
  ActivityEventType,
  Language,
  NavSection,
  ProjectData,
  Task,
  TaskStatus,
} from '../types/project';
import {
  calculateDashboardStats,
  calculatePhaseProgress,
  getNextRecommendedAction,
  sortPriorities,
} from '../utils/calculations';
import {
  AGENT_STATUS_LABELS,
  PHASE_STATUS_LABELS,
  STATUS_LABELS,
  t,
} from '../i18n/translations';
import { PriorityTag, TaskStatusTag, VerificationTag } from './StatusTag';

interface OverviewPageProps {
  lang: Language;
  data: ProjectData;
  onNavigate: (section: NavSection) => void;
  onEditTask: (task: Task) => void;
  onCreateTask: (status?: TaskStatus) => void;
  onMoveTaskStatus: (taskId: string, newStatus: TaskStatus) => void;
  onOpenShareBoard: () => void;
  onEditSnapshot?: () => void;
}

const PREVIEW_COLUMNS: {
  id: TaskStatus;
  bg: string;
  border: string;
  headerColor: string;
  badgeBg: string;
}[] = [
  {
    id: 'todo',
    bg: 'bg-[#F6F7FB]',
    border: 'border-slate-200/80',
    headerColor: 'text-slate-700',
    badgeBg: 'bg-slate-200/70 text-slate-700',
  },
  {
    id: 'in_progress',
    bg: 'bg-[#EFF6FF]/85',
    border: 'border-blue-200/75',
    headerColor: 'text-blue-700',
    badgeBg: 'bg-blue-100 text-blue-700',
  },
  {
    id: 'review',
    bg: 'bg-[#FFFBEB]/90',
    border: 'border-amber-200/80',
    headerColor: 'text-amber-800',
    badgeBg: 'bg-amber-100 text-amber-800',
  },
  {
    id: 'done',
    bg: 'bg-[#ECFDF5]/85',
    border: 'border-emerald-200/80',
    headerColor: 'text-emerald-700',
    badgeBg: 'bg-emerald-100 text-emerald-700',
  },
];

function getFileExtensionStyle(fileType: string): string {
  const ext = fileType.toLowerCase();
  if (ext === 'js' || ext === 'mjs') return 'bg-amber-100/90 text-amber-800 border-amber-200/80';
  if (ext === 'cjs') return 'bg-orange-100/90 text-orange-800 border-orange-200/80';
  if (ext === 'cs') return 'bg-violet-100/90 text-violet-800 border-violet-200/80';
  if (ext === 'md') return 'bg-sky-100/90 text-sky-800 border-sky-200/80';
  if (ext === 'json') return 'bg-emerald-100/90 text-emerald-800 border-emerald-200/80';
  return 'bg-slate-100 text-slate-700 border-slate-200/80';
}

function getAgentAvatar(agentId: string, name: string) {
  const lower = `${agentId} ${name}`.toLowerCase();
  if (lower.includes('chatgpt') || lower.includes('gpt')) {
    return {
      label: 'GPT',
      className: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs',
    };
  }
  if (lower.includes('gemini')) {
    return {
      label: '✦',
      className: 'bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-xs',
    };
  }
  if (lower.includes('1') || lower.includes('h1')) {
    return {
      label: 'H1',
      className: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-xs',
    };
  }
  return {
    label: 'H2',
    className: 'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-xs',
  };
}

function getActivityVisual(type: ActivityEventType) {
  switch (type) {
    case 'test_executed':
      return {
        bg: 'bg-violet-100/90 text-violet-600',
        icon: <FlaskConical className="w-3.5 h-3.5" />,
      };
    case 'file_discovered':
      return {
        bg: 'bg-emerald-100/90 text-emerald-600',
        icon: <Code2 className="w-3.5 h-3.5" />,
      };
    case 'sync_event':
      return {
        bg: 'bg-sky-100/90 text-sky-600',
        icon: <GitCommitHorizontal className="w-3.5 h-3.5" />,
      };
    case 'decision_recorded':
      return {
        bg: 'bg-amber-100/90 text-amber-700',
        icon: <Sparkles className="w-3.5 h-3.5" />,
      };
    default:
      return {
        bg: 'bg-indigo-100/90 text-indigo-600',
        icon: <Activity className="w-3.5 h-3.5" />,
      };
  }
}

export function OverviewPage({
  lang,
  data,
  onNavigate,
  onEditTask,
  onCreateTask,
  onMoveTaskStatus,
  onOpenShareBoard,
  onEditSnapshot,
}: OverviewPageProps) {
  const stats = calculateDashboardStats(data.tasks, data.sprints, data.agents, data.tests);
  const [selectedSprintId, setSelectedSprintId] = useState<string>(
    stats.activeSprint?.id ?? data.sprints[0]?.id ?? 'all',
  );
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const activeTasks = data.tasks.filter((tk) => !tk.isDeleted);
  const sprintTasks =
    selectedSprintId === 'all'
      ? activeTasks
      : activeTasks.filter((tk) => tk.sprintId === selectedSprintId);

  const topPriorities = sortPriorities(data.tasks).slice(0, 4);
  const recentCompleted = activeTasks.filter((tk) => tk.status === 'done').slice(0, 2);
  const blockedList = activeTasks.filter((tk) => tk.status === 'blocked');
  const needsVerificationCount = activeTasks.filter(
    (tk) => tk.verificationStatus === 'needs_verification',
  ).length;
  const nextRecommended = getNextRecommendedAction(data.tasks, lang);

  const sortedPhases = data.phases.slice().sort((a, b) => a.order - b.order);

  const getAgentName = (id?: string) =>
    data.agents.find((a) => a.id === id)?.name ?? t(lang, 'غير معين', 'Unassigned');

  return (
    <div className="space-y-4">
      {/* Compact Pastel KPI Summary Cards Row */}
      <section aria-label={t(lang, 'ملخص المشروع', 'Project Summary Metrics')}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
          {/* Overall Progress */}
          <div className="bg-gradient-to-br from-white via-[#FAF8FF] to-[#F1ECFF] rounded-2xl border border-indigo-200/75 p-3 shadow-[0_2px_10px_rgba(91,77,247,0.05)] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold text-slate-600 block">
                  {t(lang, 'التقدم العام', 'Overall Progress')}
                </span>
                <div className="text-2xl font-extrabold text-[#4F3DF5] tabular-nums mt-0.5 leading-tight">
                  {stats.overallProgressPct}%
                </div>
              </div>
              <svg
                viewBox="0 0 36 28"
                className="w-8 h-6 shrink-0 text-indigo-400"
                aria-hidden="true"
              >
                <rect x="2" y="18" width="5" height="8" rx="2" fill="currentColor" opacity="0.35" />
                <rect x="10" y="13" width="5" height="13" rx="2" fill="currentColor" opacity="0.55" />
                <rect x="18" y="8" width="5" height="18" rx="2" fill="currentColor" opacity="0.75" />
                <rect x="26" y="3" width="5" height="23" rx="2" fill="#6355F7" />
              </svg>
            </div>
            <div className="w-full h-2 bg-indigo-100/90 rounded-full mt-2.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#5B4DF7] to-[#9882FF] rounded-full transition-all duration-300"
                style={{ width: `${stats.overallProgressPct}%` }}
              />
            </div>
          </div>

          {/* Current Sprint */}
          <div className="bg-gradient-to-br from-white via-[#F9FAFF] to-[#ECF3FF] rounded-2xl border border-blue-200/75 p-3 shadow-[0_2px_10px_rgba(37,99,235,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 truncate">
                {t(lang, 'السبرنت الحالي', 'Current Sprint')}
              </span>
              <span className="w-6 h-6 rounded-lg bg-blue-100/90 text-blue-600 flex items-center justify-center shrink-0">
                <Layers className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2">
              <div className="text-[13px] font-extrabold text-indigo-950 truncate">
                {stats.activeSprint?.name ?? t(lang, 'لا يوجد', 'None')}
              </div>
              <div
                dir="ltr"
                className="text-[10px] text-slate-500 mt-1 tabular-nums flex items-center gap-1 whitespace-nowrap truncate"
              >
                <Calendar className="w-3 h-3 text-blue-500 shrink-0" />
                <span className="truncate">
                  {stats.activeSprint
                    ? `${stats.activeSprint.startDate} → ${stats.activeSprint.endDate}`
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Completed Tasks */}
          <div className="bg-gradient-to-br from-white via-[#F6FEFA] to-[#E8FBF1] rounded-2xl border border-emerald-200/80 p-3 shadow-[0_2px_10px_rgba(16,185,129,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 truncate">
                {t(lang, 'المهام المكتملة', 'Completed')}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-emerald-700 tabular-nums leading-none">
                  {stats.completedTasks}
                </span>
                <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                  / {stats.totalTasks}
                </span>
              </div>
              <span className="w-8 h-8 rounded-full bg-emerald-100/90 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* Remaining Tasks */}
          <div className="bg-gradient-to-br from-white via-[#FFFBF4] to-[#FFF4E5] rounded-2xl border border-amber-200/80 p-3 shadow-[0_2px_10px_rgba(245,158,11,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 truncate">
                {t(lang, 'المهام المتبقية', 'Remaining')}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-2xl font-extrabold text-amber-700 tabular-nums leading-none">
                  {stats.remainingTasks}
                </div>
                <div className="text-[10px] font-medium text-amber-800/80 mt-1 tabular-nums">
                  {stats.inProgressTasks} {t(lang, 'قيد التنفيذ', 'active')}
                </div>
              </div>
              <span className="w-8 h-8 rounded-full bg-amber-100/90 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* Blocked Tasks */}
          <div className="bg-gradient-to-br from-white via-[#FFF8F9] to-[#FFEFF1] rounded-2xl border border-rose-200/80 p-3 shadow-[0_2px_10px_rgba(244,63,94,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 truncate">
                {t(lang, 'المهام المحظورة', 'Blocked')}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-2xl font-extrabold text-rose-700 tabular-nums leading-none">
                  {stats.blockedTasks}
                </div>
                <div className="text-[10px] font-semibold text-rose-600 mt-1">
                  {stats.blockedTasks > 0
                    ? t(lang, 'يتطلب إجراء', 'Action needed')
                    : t(lang, 'لا يوجد', 'Clear')}
                </div>
              </div>
              <span className="w-8 h-8 rounded-full bg-rose-100/90 text-rose-600 flex items-center justify-center shrink-0">
                <AlertOctagon className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* Active AI Agents */}
          <div className="bg-gradient-to-br from-white via-[#FAF8FF] to-[#F3EFFF] rounded-2xl border border-violet-200/80 p-3 shadow-[0_2px_10px_rgba(139,92,246,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 truncate">
                {t(lang, 'الوكلاء (AI)', 'AI Agents')}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold text-violet-800 tabular-nums leading-none">
                    {stats.verifiedAgentsCount}
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    / {stats.totalAgentsCount}
                  </span>
                </div>
                <div className="text-[10px] font-medium text-amber-700 truncate mt-1">
                  {stats.verifiedAgentsCount === 0
                    ? t(lang, 'غير متحقق (بدون بوابة)', 'Unverified (No Gateway)')
                    : t(lang, 'متصل ومؤكد', 'Verified online')}
                </div>
              </div>
              <span className="w-8 h-8 rounded-full bg-violet-100/90 text-violet-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* Latest Checkpoint */}
          <div className="bg-gradient-to-br from-white via-[#F8F9FF] to-[#ECEFFE] rounded-2xl border border-indigo-200/75 p-3 shadow-[0_2px_10px_rgba(79,70,229,0.04)] flex flex-col justify-between col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 truncate">
                {t(lang, 'آخر نقطة حفظ', 'Checkpoint')}
              </span>
              <span className="w-6 h-6 rounded-lg bg-indigo-100/90 text-indigo-600 flex items-center justify-center shrink-0">
                <GitCommitHorizontal className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2">
              <div className="text-xs font-extrabold text-indigo-950 truncate">
                {data.syncMeta.lastGitCheckpoint?.label ===
                'Baseline Inventory (Unverified via Local Git)'
                  ? t(lang, 'جرد مبدئي (غير متحقق عبر Git)', 'Baseline Inventory (Unverified via Local Git)')
                  : data.syncMeta.lastGitCheckpoint?.label ?? t(lang, 'غير متحقق', 'Unverified')}
              </div>
              <div className="text-[10px] font-medium text-amber-700 mt-1 truncate">
                {data.syncMeta.gatewayConnected
                  ? t(lang, 'متحقق عبر Git', 'Verified via Git')
                  : t(lang, 'بانتظار فحص Git المحلي', 'Awaiting local Git scan')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split: Embedded Sprint Board Preview + Current Status & Next Step */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Embedded Sprint Board Preview (8 cols) */}
        <section className="xl:col-span-8 bg-white/95 rounded-2xl border border-indigo-100/90 p-3.5 shadow-[0_2px_14px_rgba(79,70,229,0.04)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </span>
              <h2 className="text-sm font-extrabold text-slate-900">
                {t(lang, 'لوحة السبرنت السريعة', 'Sprint Board Preview')}
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 tabular-nums">
                {sprintTasks.length} {t(lang, 'مهام', 'tasks')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={selectedSprintId}
                onChange={(e) => setSelectedSprintId(e.target.value)}
                aria-label={t(lang, 'اختيار السبرنت', 'Select Sprint')}
                className="px-2.5 py-1 rounded-xl border border-indigo-200/70 bg-[#F8F7FF] text-xs font-semibold text-indigo-900"
              >
                <option value="all">{t(lang, 'جميع السبرنتات', 'All Sprints')}</option>
                {data.sprints.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onOpenShareBoard}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-indigo-200 bg-indigo-50/75 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/80 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'رابط مشاركة', 'Share Link')}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('sprint-board')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'عرض كامل', 'Full Board')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {PREVIEW_COLUMNS.map((col) => {
              const colTasks = sprintTasks.filter((tk) => tk.status === col.id);
              return (
                <div
                  key={col.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedTaskId) {
                      onMoveTaskStatus(draggedTaskId, col.id);
                      setDraggedTaskId(null);
                    }
                  }}
                  className={`rounded-xl border ${col.border} ${col.bg} p-2 flex flex-col gap-2 min-h-[195px]`}
                >
                  <div className="flex items-center justify-between px-1">
                    <span className={`text-[11.5px] font-extrabold ${col.headerColor}`}>
                      {STATUS_LABELS[col.id][lang]}
                    </span>
                    <span
                      className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${col.badgeBg}`}
                    >
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="space-y-1.5 flex-1">
                    {colTasks.slice(0, 3).map((tk) => (
                      <div
                        key={tk.id}
                        draggable
                        onDragStart={() => setDraggedTaskId(tk.id)}
                        className="bg-white rounded-xl border border-slate-200/80 p-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-indigo-300 hover:shadow-xs transition-all cursor-grab active:cursor-grabbing space-y-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => onEditTask(tk)}
                          className="text-start w-full flex items-start gap-1.5 text-[11.5px] font-bold text-slate-900 hover:text-indigo-700 leading-snug"
                        >
                          {tk.status === 'done' ? (
                            <CheckSquare className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
                          )}
                          <span className="line-clamp-2">{tk.title}</span>
                        </button>
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <PriorityTag priority={tk.priority} lang={lang} />
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-500 truncate max-w-[92px]">
                            <Bot className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{getAgentName(tk.assignedAgentId)}</span>
                          </span>
                        </div>
                      </div>
                    ))}
                    {colTasks.length > 3 && (
                      <button
                        type="button"
                        onClick={() => onNavigate('sprint-board')}
                        className="w-full py-0.5 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        +{colTasks.length - 3} {t(lang, 'مهام أخرى', 'more')}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onCreateTask(col.id)}
                    className="w-full py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-indigo-700 hover:bg-white/90 flex items-center justify-center gap-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t(lang, 'إضافة مهمة', 'Add Task')}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Current Priorities Strip */}
          <div className="pt-2.5 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-800">
                {t(lang, 'الأولويات الحالية (مرتبة حسب التأثير)', 'Current Top Priorities')}
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-0.5"
              >
                <span>{t(lang, 'كل المهام', 'All Tasks')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {topPriorities.map((tk) => (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => onEditTask(tk)}
                  className="text-start rounded-xl border border-slate-200/80 bg-slate-50/40 p-2.5 hover:border-indigo-300 hover:bg-[#FAF8FF] transition-all space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">{tk.title}</span>
                    <PriorityTag priority={tk.priority} lang={lang} />
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-1">{tk.descriptionAr}</p>
                  <div className="flex items-center justify-between gap-2">
                    <TaskStatusTag status={tk.status} lang={lang} />
                    <span className="text-[10.5px] text-slate-500 font-mono-code truncate max-w-[140px]">
                      {tk.relatedFiles[0] ?? getAgentName(tk.assignedAgentId)}
                    </span>
                  </div>
                  {tk.nextAction && (
                    <div className="text-[10.5px] text-indigo-700 bg-indigo-50/80 px-2 py-0.5 rounded-md truncate">
                      {t(lang, 'الخطوة التالية:', 'Next:')} {tk.nextAction}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right/End Column: Status Panel + Next Step + Historical Data Snapshot (4 cols) */}
        <div className="xl:col-span-4 space-y-3.5">
          {/* Current Project Status — Mint-Green Luminous Callout */}
          <section className="bg-white/95 rounded-2xl border border-indigo-100/90 p-3.5 shadow-[0_2px_14px_rgba(79,70,229,0.04)] space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Activity className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-sm font-extrabold text-slate-900">
                {t(lang, 'الحالة الحالية للمشروع', 'Current Project Status')}
              </h2>
            </div>

            <div className="rounded-xl bg-gradient-to-br from-[#ECFDF5] to-[#E6FAEF] border border-emerald-200/80 p-2.5 text-xs text-emerald-950 flex items-start gap-2.5 leading-relaxed">
              <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                <Check className="w-3.5 h-3.5" />
              </span>
              <div className="space-y-0.5">
                <div className="font-bold text-emerald-900">
                  {t(lang, 'ما يُعمل عليه حالياً:', 'Currently in progress:')}
                </div>
                <p className="text-[11.5px] text-emerald-900/90">
                  {t(
                    lang,
                    'التركيز الأساسي على تحسين أداء الشارت في app/chart.js داخل WebView2 دون حذف أي مؤشرات، والتحقق من تطابق كاش Backtest.',
                    'Primary focus on app/chart.js pan/zoom performance inside WebView2 without removing indicators, plus Backtest Result Cache verification.',
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-2">
                <div className="text-[10.5px] text-emerald-700 font-bold">
                  {t(lang, 'مكتمل مؤخراً', 'Recently Done')}
                </div>
                <div className="text-slate-800 font-semibold mt-0.5 truncate">
                  {recentCompleted[0]?.title ?? t(lang, 'لا يوجد', 'None')}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50/75 border border-amber-100 p-2">
                <div className="text-[10.5px] text-amber-800 font-bold">
                  {t(lang, 'يحتاج تحققاً', 'Needs Verification')}
                </div>
                <div className="text-slate-900 font-extrabold tabular-nums mt-0.5">
                  {needsVerificationCount} {t(lang, 'مهام', 'tasks')}
                </div>
              </div>
            </div>

            {blockedList.length > 0 && (
              <div className="rounded-xl bg-rose-50/80 border border-rose-200/80 p-2 text-xs text-rose-800 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <div className="min-w-0">
                  <span className="font-bold">{t(lang, 'محظور:', 'Blocked:')} </span>
                  <span className="truncate">{blockedList[0].title}</span>
                </div>
              </div>
            )}
          </section>

          {/* Next Recommended Step — Luminous Lavender-Violet Card */}
          <section className="bg-white/95 rounded-2xl border border-violet-200/80 p-3.5 shadow-[0_2px_14px_rgba(124,58,237,0.05)] space-y-2">
            <div className="flex items-center gap-2 text-violet-800">
              <span className="w-6 h-6 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-sm font-extrabold">
                {t(lang, 'الخطوة التالية الموصى بها', 'Next Recommended Action')}
              </h2>
            </div>
            <div className="rounded-xl bg-gradient-to-br from-[#F6F3FF] to-[#ECE6FE] border border-violet-200/80 p-2.5 flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-violet-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                <Target className="w-3.5 h-3.5" />
              </span>
              <p className="text-[11.5px] font-medium text-slate-800 leading-relaxed">
                {nextRecommended}
              </p>
            </div>
          </section>

          {/* Historical Market Data Snapshot */}
          <section className="bg-white/95 rounded-2xl border border-violet-200/75 p-3.5 shadow-[0_2px_14px_rgba(79,70,229,0.04)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold text-slate-900">
                {t(lang, 'آخر لقطة بيانات تاريخية مسجلة', 'Last Recorded Data Snapshot')}
              </h2>
              <div className="flex items-center gap-1">
                <VerificationTag status="historical" lang={lang} />
                {onEditSnapshot && (
                  <button
                    type="button"
                    onClick={onEditSnapshot}
                    aria-label={t(lang, 'تعديل اللقطة التاريخية', 'Edit historical snapshot')}
                    title={t(lang, 'تعديل اللقطة التاريخية', 'Edit historical snapshot')}
                    className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
              <span dir="ltr" className="tabular-nums">{data.historicalSnapshot.asOfDate}</span>
              <span>·</span>
              <span className="font-mono-code font-bold text-indigo-800">
                {data.historicalSnapshot.contract}
              </span>
              <span>·</span>
              <span dir="ltr" className="tabular-nums">{data.historicalSnapshot.recordedPeriod}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs pt-0.5">
              <div className="bg-[#F8F8FC] border border-slate-100 rounded-xl p-2">
                <div className="text-[10.5px] text-slate-500">{t(lang, 'الجلسات المستوردة', 'Sessions')}</div>
                <div dir="ltr" className="font-extrabold text-slate-900 tabular-nums text-start">
                  {data.historicalSnapshot.importedSessions} / {data.historicalSnapshot.totalSessions}
                </div>
              </div>
              <div className="bg-[#F8F8FC] border border-slate-100 rounded-xl p-2">
                <div className="text-[10.5px] text-slate-500">{t(lang, 'الشموع', 'Candles')}</div>
                <div dir="ltr" className="font-extrabold text-slate-900 tabular-nums text-start">
                  {data.historicalSnapshot.candles.toLocaleString()}
                </div>
              </div>
              <div className="bg-[#F8F8FC] border border-slate-100 rounded-xl p-2">
                <div className="text-[10.5px] text-slate-500">{t(lang, 'الصفقات', 'Trades')}</div>
                <div dir="ltr" className="font-extrabold text-slate-900 tabular-nums text-start">
                  {data.historicalSnapshot.trades.toLocaleString()}
                </div>
              </div>
              <div className="bg-[#F8F8FC] border border-slate-100 rounded-xl p-2">
                <div className="text-[10.5px] text-slate-500">{t(lang, 'حجم مضغوط', 'Compressed')}</div>
                <div dir="ltr" className="font-extrabold text-slate-900 tabular-nums text-start">
                  ~{data.historicalSnapshot.compressedSizeMb} MB
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Lower 3-Column Bento: Files Map + AI Agents + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Files Map Preview */}
        <section className="bg-white/95 rounded-2xl border border-indigo-100/90 p-3.5 shadow-[0_2px_14px_rgba(79,70,229,0.04)] space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <FolderOpen className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-sm font-extrabold text-slate-900">
                {t(lang, 'خريطة الملفات', 'Project Files Map')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('files')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              {t(lang, 'استكشاف', 'Explore')}
            </button>
          </div>
          <div
            dir="ltr"
            className="text-[10.5px] font-mono-code text-slate-600 bg-[#F7F8FC] border border-slate-100 px-2.5 py-1.5 rounded-lg truncate flex items-center gap-1.5"
          >
            <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">{data.projectRoot}</span>
          </div>
          <div className="space-y-1">
            {data.files.slice(0, 6).map((f) => {
              const isNested = f.relativePath.includes('/') || f.relativePath.includes('\\');
              return (
                <div
                  key={f.id}
                  className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 text-xs ${
                    isNested ? 'ps-4' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span dir="ltr" className="font-mono-code text-slate-800 truncate">
                      {f.relativePath}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {f.verificationState === 'verified_by_gateway' && (
                      <span
                        title={t(lang, 'متحقق محلياً', 'Locally verified')}
                        className="w-2 h-2 rounded-full bg-emerald-500"
                      />
                    )}
                    {f.verificationState === 'candidate_unverified' && (
                      <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/70 font-semibold">
                        {t(lang, 'مرشح', 'Candidate')}
                      </span>
                    )}
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded border font-bold uppercase ${getFileExtensionStyle(f.fileType)}`}
                    >
                      {f.fileType}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* AI Agents Preview */}
        <section className="bg-white/95 rounded-2xl border border-indigo-100/90 p-3.5 shadow-[0_2px_14px_rgba(79,70,229,0.04)] space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
                <Bot className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-sm font-extrabold text-slate-900">
                {t(lang, 'الوكلاء (AI Agents)', 'AI Agents')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agents')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              {t(lang, 'إدارة', 'Manage')}
            </button>
          </div>
          <div className="space-y-1.5">
            {data.agents.map((ag) => {
              const avatar = getAgentAvatar(ag.id, ag.name);
              const isConnected = ag.connectionStatus === 'connected';
              return (
                <div
                  key={ag.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl border border-slate-100 bg-[#FAFBFD] hover:border-indigo-200/70 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${avatar.className}`}
                    >
                      {avatar.label}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{ag.name}</div>
                      <div className="text-[10.5px] text-slate-500 truncate">
                        {lang === 'ar' ? ag.roleAr : ag.roleEn}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                      isConnected
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                        : 'bg-amber-50 text-amber-800 border-amber-200/75'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isConnected ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    {AGENT_STATUS_LABELS[ag.connectionStatus][lang]}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Activity Preview */}
        <section className="bg-white/95 rounded-2xl border border-indigo-100/90 p-3.5 shadow-[0_2px_14px_rgba(79,70,229,0.04)] space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                <Activity className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-sm font-extrabold text-slate-900">
                {t(lang, 'النشاط الأخير', 'Recent Activity')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              {t(lang, 'السجل الكامل', 'Full Log')}
            </button>
          </div>
          <div className="space-y-1.5">
            {data.activities.slice(0, 4).map((act) => {
              const visual = getActivityVisual(act.eventType);
              return (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl border border-slate-100 bg-[#FAFBFD]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${visual.bg}`}
                    >
                      {visual.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-800 truncate">
                        {lang === 'ar' ? act.titleAr : act.titleEn}
                      </div>
                      <div className="text-[10.5px] text-slate-400 truncate">{act.source}</div>
                    </div>
                  </div>
                  <span className="text-[10.5px] text-slate-400 tabular-nums shrink-0">
                    {new Date(act.timestamp).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Connected Horizontal Roadmap Stepper (Phases 0–4) */}
      <section className="bg-white/95 rounded-2xl border border-indigo-100/90 p-3.5 shadow-[0_2px_14px_rgba(79,70,229,0.04)] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Calendar className="w-3.5 h-3.5" />
            </span>
            <h2 className="text-sm font-extrabold text-slate-900">
              {t(lang, 'الجدول الزمني وخارطة الطريق (Phases 0–4)', 'Project Roadmap Overview')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            {t(lang, 'تفاصيل المراحل', 'Open Roadmap')}
          </button>
        </div>

        <div className="relative">
          {/* Connecting baseline track on medium+ screens */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-4 inset-x-10 h-0.5 bg-gradient-to-r from-emerald-400/70 via-indigo-400/60 to-slate-200"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 relative">
            {sortedPhases.map((phase) => {
              const prog = calculatePhaseProgress(phase);
              const isCurrent = phase.status === 'in_progress';
              const isDone = phase.status === 'completed';
              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => onNavigate('roadmap')}
                  className="group flex flex-col items-center text-center px-2 py-1.5 rounded-xl hover:bg-[#F8F7FF] transition-colors space-y-1.5"
                >
                  {/* Stepper Node */}
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center relative z-10 transition-transform group-hover:scale-105 ${
                      isDone
                        ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                        : isCurrent
                          ? 'bg-white border-[4px] border-indigo-600 shadow-[0_0_0_4px_rgba(79,70,229,0.16)]'
                          : 'bg-white border-[3px] border-slate-300'
                    }`}
                  >
                    {isDone ? (
                      <Check className="w-4 h-4 stroke-[2.75]" />
                    ) : isCurrent ? (
                      <span className="w-2 h-2 rounded-full bg-indigo-600" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                    )}
                  </div>

                  {/* Phase Title & Code */}
                  <div className="space-y-0.5 w-full">
                    <div className="text-[10.5px] font-bold text-indigo-600 font-mono-code">
                      {phase.code}
                    </div>
                    <div className="text-xs font-extrabold text-slate-900 line-clamp-1">
                      {lang === 'ar' ? phase.titleAr : phase.titleEn || phase.titleAr}
                    </div>
                    <div className="flex items-center justify-center gap-1.5 text-[10.5px]">
                      <span
                        className={
                          isDone
                            ? 'text-emerald-700 font-bold'
                            : isCurrent
                              ? 'text-indigo-700 font-bold'
                              : 'text-slate-500 font-medium'
                        }
                      >
                        {PHASE_STATUS_LABELS[phase.status][lang]}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500 font-semibold tabular-nums">
                        {prog.completed}/{prog.total}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
