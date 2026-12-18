import { useState } from 'react';
import {
  Kanban,
  Plus,
  Search,
  Share2,
  Table2,
  X,
} from 'lucide-react';
import type {
  Language,
  ProjectData,
  Sprint,
  Task,
  TaskPriority,
  TaskStatus,
} from '../types/project';
import { filterTasks } from '../utils/calculations';
import { getSavedBoardView, saveBoardView } from '../storage/idb';
import { PRIORITY_LABELS, STATUS_LABELS, t } from '../i18n/translations';
import { PriorityTag, TaskStatusTag, VerificationTag } from './StatusTag';

interface SprintBoardPageProps {
  lang: Language;
  data: ProjectData;
  onEditTask: (task: Task) => void;
  onCreateTask: (status?: TaskStatus) => void;
  onMoveTaskStatus: (taskId: string, newStatus: TaskStatus) => void;
  onCreateSprint: (sprint: Sprint) => void;
  onOpenShareBoard: () => void;
}

const COLUMNS: { id: TaskStatus; headerBg: string; border: string }[] = [
  { id: 'backlog', headerBg: 'bg-slate-100/80 text-slate-700', border: 'border-slate-200' },
  { id: 'todo', headerBg: 'bg-indigo-50 text-indigo-800', border: 'border-indigo-200/80' },
  { id: 'in_progress', headerBg: 'bg-blue-50 text-blue-800', border: 'border-blue-200/80' },
  { id: 'review', headerBg: 'bg-amber-50 text-amber-800', border: 'border-amber-200/80' },
  { id: 'done', headerBg: 'bg-emerald-50 text-emerald-800', border: 'border-emerald-200/80' },
  { id: 'blocked', headerBg: 'bg-rose-50 text-rose-800', border: 'border-rose-200/80' },
];

export function SprintBoardPage({
  lang,
  data,
  onEditTask,
  onCreateTask,
  onMoveTaskStatus,
  onCreateSprint,
  onOpenShareBoard,
}: SprintBoardPageProps) {
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>(getSavedBoardView);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [sprintFilter, setSprintFilter] = useState<string>('all');
  const [agentFilter, setAgentFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const [showSprintForm, setShowSprintForm] = useState(false);
  const [sprintName, setSprintName] = useState('');
  const [sprintGoal, setSprintGoal] = useState('');
  const [sprintStart, setSprintStart] = useState('2026-12-25');
  const [sprintEnd, setSprintEnd] = useState('2027-01-04');

  const filtered = filterTasks(data.tasks, {
    search,
    priority: priorityFilter,
    sprintId: sprintFilter,
    agentId: agentFilter,
    status: statusFilter,
  });

  const handleToggleView = (mode: 'kanban' | 'table') => {
    setViewMode(mode);
    saveBoardView(mode);
  };

  const handleCreateSprintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sprintName.trim()) return;
    const now = new Date().toISOString();
    onCreateSprint({
      id: `sprint-${Date.now().toString(36)}`,
      name: sprintName.trim(),
      goalAr: sprintGoal.trim() || sprintName.trim(),
      status: 'planned',
      startDate: sprintStart,
      endDate: sprintEnd,
      createdAt: now,
      updatedAt: now,
    });
    setSprintName('');
    setSprintGoal('');
    setShowSprintForm(false);
  };

  const getAgentName = (id?: string) =>
    data.agents.find((a) => a.id === id)?.name ?? t(lang, 'غير معين', 'Unassigned');

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {t(lang, 'لوحة السبرنتات التفاعلية', 'Interactive Sprint Board')}
            </h2>
            <p className="text-xs text-slate-500">
              {t(
                lang,
                'اسحب المهام بين الأعمدة الستة أو بدّل بين عرض Kanban والجدول.',
                'Drag tasks across the 6 workflow columns or switch between Kanban and Table views.',
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Kanban / Table Switch */}
            <div className="flex items-center p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => handleToggleView('kanban')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === 'kanban'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" />
                <span>Kanban</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleView('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'جدول', 'Table')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenShareBoard}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/70 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/70"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t(lang, 'مشاركة اللوحة', 'Share Board')}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSprintForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t(lang, 'سبرنت جديد', 'New Sprint')}</span>
            </button>

            <button
              type="button"
              onClick={() => onCreateTask('todo')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t(lang, 'مهمة جديدة', 'Add Task')}</span>
            </button>
          </div>
        </div>

        {/* New Sprint Inline Drawer */}
        {showSprintForm && (
          <form
            onSubmit={handleCreateSprintSubmit}
            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                {t(lang, 'اسم السبرنت *', 'Sprint Name *')}
              </label>
              <input
                type="text"
                required
                value={sprintName}
                onChange={(e) => setSprintName(e.target.value)}
                placeholder="Sprint: H2-A Validation"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                {t(lang, 'هدف السبرنت', 'Sprint Goal')}
              </label>
              <input
                type="text"
                value={sprintGoal}
                onChange={(e) => setSprintGoal(e.target.value)}
                placeholder={t(lang, 'الهدف الأساسي للفترة', 'Primary goal')}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  {t(lang, 'البداية', 'Start')}
                </label>
                <input
                  type="date"
                  value={sprintStart}
                  onChange={(e) => setSprintStart(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  {t(lang, 'النهاية', 'End')}
                </label>
                <input
                  type="date"
                  value={sprintEnd}
                  onChange={(e) => setSprintEnd(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 py-1.5 px-3 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                {t(lang, 'حفظ', 'Save')}
              </button>
              <button
                type="button"
                onClick={() => setShowSprintForm(false)}
                aria-label="Cancel new sprint"
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'بحث في اللوحة...', 'Search tasks...')}
              className="w-full ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-indigo-400"
            />
          </div>

          <select
            value={sprintFilter}
            onChange={(e) => setSprintFilter(e.target.value)}
            aria-label={t(lang, 'تصفية حسب السبرنت', 'Filter by Sprint')}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          >
            <option value="all">{t(lang, 'كل السبرنتات', 'All Sprints')}</option>
            {data.sprints.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {sp.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
            aria-label={t(lang, 'تصفية حسب الأولوية', 'Filter by Priority')}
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
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            aria-label={t(lang, 'تصفية حسب الوكيل', 'Filter by Agent')}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          >
            <option value="all">{t(lang, 'كل الوكلاء', 'All Agents')}</option>
            <option value="unassigned">{t(lang, 'غير معين', 'Unassigned')}</option>
            {data.agents.map((ag) => (
              <option key={ag.id} value={ag.id}>
                {ag.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
            aria-label={t(lang, 'تصفية حسب الحالة', 'Filter by Status')}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          >
            <option value="all">{t(lang, 'كل الحالات', 'All Statuses')}</option>
            {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((st) => (
              <option key={st} value={st}>
                {STATUS_LABELS[st][lang]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Kanban or Table View */}
      {viewMode === 'kanban' ? (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-start min-w-0 xl:min-w-[1320px]">
            {COLUMNS.map((col) => {
              const colTasks = filtered.filter((tk) => tk.status === col.id);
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
                  data-testid={`kanban-col-${col.id}`}
                  className={`rounded-2xl border ${col.border} bg-white/80 p-2.5 min-h-[420px] flex flex-col gap-2.5`}
                >
                  <div className={`flex items-center justify-between px-2.5 py-2 rounded-xl ${col.headerBg}`}>
                    <span className="text-xs font-bold">{STATUS_LABELS[col.id][lang]}</span>
                    <span className="text-xs font-bold tabular-nums">{colTasks.length}</span>
                  </div>

                  <div className="space-y-2 flex-1">
                    {colTasks.map((tk) => (
                      <div
                        key={tk.id}
                        draggable
                        onDragStart={() => setDraggedTaskId(tk.id)}
                        className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-xs hover:border-indigo-300 transition-all cursor-grab active:cursor-grabbing space-y-2"
                      >
                        <button
                          type="button"
                          onClick={() => onEditTask(tk)}
                          className="text-start w-full text-xs font-bold text-slate-900 hover:text-indigo-700 leading-snug"
                        >
                          {lang === 'ar' ? tk.title : tk.titleEn || tk.title}
                        </button>
                        <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                          {tk.descriptionAr}
                        </p>
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <PriorityTag priority={tk.priority} lang={lang} />
                          <VerificationTag status={tk.verificationStatus} lang={lang} />
                        </div>
                        {tk.relatedFiles.length > 0 && (
                          <div dir="ltr" className="text-[10.5px] font-mono-code text-slate-500 truncate text-start">
                            {tk.relatedFiles[0]}
                            {tk.relatedFiles.length > 1 ? ` +${tk.relatedFiles.length - 1}` : ''}
                          </div>
                        )}
                        <div className="flex flex-col gap-1.5 pt-1.5 border-t border-slate-100 text-[11px] text-slate-600">
                          <span className="truncate font-medium">{getAgentName(tk.assignedAgentId)}</span>
                          <select
                            value={tk.status}
                            aria-label={`${t(lang, 'تغيير حالة', 'Move')} ${tk.title}`}
                            onChange={(e) => onMoveTaskStatus(tk.id, e.target.value as TaskStatus)}
                            className="w-full text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-700"
                          >
                            {COLUMNS.map((c) => (
                              <option key={c.id} value={c.id}>
                                {STATUS_LABELS[c.id][lang]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}

                    {colTasks.length === 0 && (
                      <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-[11px] text-slate-400">
                        {t(lang, 'اسحب مهمة هنا', 'Drop task here')}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onCreateTask(col.id)}
                    className="w-full py-1.5 rounded-xl border border-dashed border-slate-200 text-[11px] font-medium text-slate-500 hover:text-indigo-700 hover:border-indigo-300 flex items-center justify-center gap-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t(lang, 'إضافة', 'Add')}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">{t(lang, 'المهمة', 'Task')}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t(lang, 'الحالة', 'Status')}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t(lang, 'الأولوية', 'Priority')}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t(lang, 'الوكيل', 'Agent')}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t(lang, 'التحقق', 'Verification')}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t(lang, 'الجهد (مقدر/فعلي)', 'Effort (Est/Act)')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((tk) => (
                  <tr
                    key={tk.id}
                    onClick={() => onEditTask(tk)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{tk.title}</div>
                      <div className="text-[11px] text-slate-500 font-mono-code mt-0.5">
                        {tk.relatedFiles.join(', ') || tk.id}
                      </div>
                    </td>
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={tk.status}
                        aria-label={`Change status for ${tk.title}`}
                        onChange={(e) => onMoveTaskStatus(tk.id, e.target.value as TaskStatus)}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                      >
                        {COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {STATUS_LABELS[c.id][lang]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <PriorityTag priority={tk.priority} lang={lang} />
                    </td>
                    <td className="px-3 py-3 text-slate-700">{getAgentName(tk.assignedAgentId)}</td>
                    <td className="px-3 py-3">
                      <VerificationTag status={tk.verificationStatus} lang={lang} />
                    </td>
                    <td className="px-3 py-3 tabular-nums text-slate-600">
                      {tk.estimatedHours ?? 0}h / {tk.actualHours ?? 0}h
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                      {t(lang, 'لا توجد مهام مطابقة للفلاتر الحالية.', 'No tasks match current filters.')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
