import { useState } from 'react';
import {
  Archive,
  CheckSquare,
  FileCode2,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  Language,
  ProjectData,
  Task,
  TaskPriority,
  TaskStatus,
  VerificationStatus,
} from '../types/project';
import { filterTasks } from '../utils/calculations';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  VERIFICATION_LABELS,
  t,
} from '../i18n/translations';
import { PriorityTag, TaskStatusTag, VerificationTag } from './StatusTag';
import { ConfirmDialog } from './ConfirmDialog';

interface TasksPageProps {
  lang: Language;
  data: ProjectData;
  onEditTask: (task: Task) => void;
  onCreateTask: () => void;
  onMoveTaskStatus: (taskId: string, newStatus: TaskStatus) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onRestoreTask: (taskId: string) => void;
  onPermanentDeleteTask: (taskId: string) => void;
  onOpenHandoff: (task: Task) => void;
}

export function TasksPage({
  lang,
  data,
  onEditTask,
  onCreateTask,
  onMoveTaskStatus,
  onToggleSubtask,
  onRestoreTask,
  onPermanentDeleteTask,
  onOpenHandoff,
}: TasksPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [verificationFilter, setVerificationFilter] = useState<VerificationStatus | 'all'>('all');
  const [viewMode, setViewMode] = useState<'active' | 'archived'>('active');
  const [hardDeleteTarget, setHardDeleteTarget] = useState<Task | null>(null);

  const filtered = filterTasks(data.tasks, {
    search,
    status: statusFilter,
    priority: priorityFilter,
    verification: verificationFilter,
  });

  const archivedTasks = data.tasks.filter((tk) => {
    if (!tk.isDeleted) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      tk.title.toLowerCase().includes(q) ||
      (tk.titleEn ?? '').toLowerCase().includes(q) ||
      tk.id.toLowerCase().includes(q)
    );
  });

  const getSprintName = (id: string) =>
    data.sprints.find((s) => s.id === id)?.name ?? id;

  const getAgentName = (id?: string) =>
    data.agents.find((a) => a.id === id)?.name ?? t(lang, 'غير معين', 'Unassigned');

  return (
    <div className="space-y-4">
      {/* Header & Rule Notice */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {t(lang, 'سجل المهام المنظم', 'Structured Tasks Registry')}
            </h2>
            <p className="text-xs text-slate-500">
              {t(
                lang,
                'تمييز صارم بين الحقائق الموثقة، السجلات التاريخية، والعناصر التي تحتاج تحققاً فعلياً.',
                'Distinguishes verified facts, historical records, and items needing fresh verification.',
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('active')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === 'active'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t(lang, 'المهام النشطة', 'Active')} (
                {data.tasks.filter((tk) => !tk.isDeleted).length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('archived')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === 'archived'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Archive className="w-3.5 h-3.5" />
                <span>
                  {t(lang, 'المحذوفات المؤقتة', 'Archived')} (
                  {data.tasks.filter((tk) => tk.isDeleted).length})
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={onCreateTask}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              <span>{t(lang, 'مهمة جديدة', 'New Task')}</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-amber-50/70 border border-amber-200/70 px-3 py-2 text-xs text-amber-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            {t(
              lang,
              'سياسة الاعتماد: لا تُعتبر المهمة مكتملة لمجرد بدء العمل عليها؛ يجب توفر دليل إنجاز أو مخرج اختبار.',
              'Verification Rule: Never mark a task Done merely because work started — require completion evidence.',
            )}
          </span>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'بحث بالاسم، المعرف، أو الملف...', 'Search title, ID, or file...')}
              className="w-full ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-indigo-400"
            />
          </div>

          {viewMode === 'active' && (
            <>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
                aria-label={t(lang, 'تصفية بالحالة', 'Filter by status')}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              >
                <option value="all">{t(lang, 'كل الحالات', 'All Statuses')}</option>
                {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s][lang]}
                  </option>
                ))}
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
                aria-label={t(lang, 'تصفية بالأولوية', 'Filter by priority')}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              >
                <option value="all">{t(lang, 'كل الأولويات', 'All Priorities')}</option>
                {(Object.keys(PRIORITY_LABELS) as TaskPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p][lang]}
                  </option>
                ))}
              </select>

              <select
                value={verificationFilter}
                onChange={(e) => setVerificationFilter(e.target.value as VerificationStatus | 'all')}
                aria-label={t(lang, 'تصفية بحالة التحقق', 'Filter by verification status')}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              >
                <option value="all">{t(lang, 'كل مستويات التحقق', 'All Verification States')}</option>
                {(Object.keys(VERIFICATION_LABELS) as VerificationStatus[]).map((v) => (
                  <option key={v} value={v}>
                    {VERIFICATION_LABELS[v][lang]}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      </div>

      {/* Active Tasks vs Archived Tasks */}
      {viewMode === 'active' ? (
        <div className="space-y-3">
          {filtered.map((tk) => {
            const doneSub = tk.subtasks.filter((s) => s.completed).length;
            return (
              <article
                key={tk.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:border-indigo-200 transition-all space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono-code text-slate-400">{tk.id}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-[11px] text-slate-500">{getSprintName(tk.sprintId)}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-[11px] text-slate-500">{tk.sourceOfInfo}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditTask(tk)}
                      className="text-start text-sm font-bold text-slate-900 hover:text-indigo-700 transition-colors"
                    >
                      {tk.title}
                    </button>
                    {tk.titleEn && <div className="text-xs text-slate-500">{tk.titleEn}</div>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <PriorityTag priority={tk.priority} lang={lang} />
                    <TaskStatusTag status={tk.status} lang={lang} />
                    <VerificationTag status={tk.verificationStatus} lang={lang} />
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{tk.descriptionAr}</p>

                {tk.technicalDetails && (
                  <div className="text-[11px] font-mono-code text-slate-600 bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                    {tk.technicalDetails}
                  </div>
                )}

                {/* Inline Subtask Checkboxes */}
                {tk.subtasks.length > 0 && (
                  <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                      <span>{t(lang, 'المهام الفرعية (تحديث مباشر)', 'Subtasks (Inline Checklist)')}</span>
                      <span className="tabular-nums">
                        {doneSub}/{tk.subtasks.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                      {tk.subtasks.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => onToggleSubtask(tk.id, sub.id)}
                          className="flex items-center gap-2 text-start px-2 py-1 rounded-lg hover:bg-white transition-colors text-xs"
                        >
                          {sub.completed ? (
                            <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className={sub.completed ? 'line-through text-slate-400' : 'text-slate-700'}>
                            {sub.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-slate-600">
                    <span>
                      <strong className="text-slate-700">{t(lang, 'الوكيل:', 'Agent:')}</strong>{' '}
                      {getAgentName(tk.assignedAgentId)}
                    </span>
                    {tk.dueDate && (
                      <span>
                        <strong className="text-slate-700">{t(lang, 'الاستحقاق:', 'Due:')}</strong>{' '}
                        <span className="tabular-nums">{tk.dueDate}</span>
                      </span>
                    )}
                    {tk.relatedFiles.length > 0 && (
                      <span className="inline-flex items-center gap-1 font-mono-code text-[11px] text-indigo-700">
                        <FileCode2 className="w-3.5 h-3.5" />
                        {tk.relatedFiles.join(' · ')}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenHandoff(tk)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50/70 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/70"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t(lang, 'أمر للوكيل', 'AI Handoff')}</span>
                    </button>
                    <select
                      value={tk.status}
                      aria-label={`Status for ${tk.title}`}
                      onChange={(e) => onMoveTaskStatus(tk.id, e.target.value as TaskStatus)}
                      className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                    >
                      {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s][lang]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onEditTask(tk)}
                      className="px-3 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {t(lang, 'تفاصيل / تعديل', 'Inspect / Edit')}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {filtered.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
              {t(lang, 'لا توجد مهام مطابقة.', 'No matching tasks found.')}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {archivedTasks.map((tk) => (
            <article
              key={tk.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono-code">
                  <span>{tk.id}</span>
                  <span>·</span>
                  <span>{getSprintName(tk.sprintId)}</span>
                </div>
                <div className="text-sm font-bold text-slate-800">{tk.title}</div>
                <p className="text-xs text-slate-500 line-clamp-1">{tk.descriptionAr}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onRestoreTask(tk.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t(lang, 'استعادة المهمة', 'Restore')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHardDeleteTarget(tk)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t(lang, 'حذف نهائي', 'Delete Forever')}</span>
                </button>
              </div>
            </article>
          ))}

          {archivedTasks.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
              {t(lang, 'لا توجد مهام محذوفة مؤقتاً.', 'No soft-deleted tasks in archive.')}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(hardDeleteTarget)}
        lang={lang}
        title={t(lang, 'تأكيد الحذف النهائي', 'Confirm Permanent Deletion')}
        message={t(
          lang,
          `سيتم حذف المهمة "${hardDeleteTarget?.title ?? ''}" نهائياً من السجل المحلي. لا يمكن التراجع عن هذه الخطوة.`,
          `Task "${hardDeleteTarget?.title ?? ''}" will be permanently removed from local workspace. This cannot be undone.`,
        )}
        confirmLabel={t(lang, 'حذف نهائي', 'Delete Forever')}
        onConfirm={() => {
          if (hardDeleteTarget) {
            onPermanentDeleteTask(hardDeleteTarget.id);
            setHardDeleteTarget(null);
          }
        }}
        onCancel={() => setHardDeleteTarget(null)}
      />
    </div>
  );
}
