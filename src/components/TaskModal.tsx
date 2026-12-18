import { useState, useEffect } from 'react';
import {
  CheckSquare,
  FileCode2,
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Agent,
  Language,
  ProjectFile,
  Sprint,
  Subtask,
  Task,
  TaskPriority,
  TaskStatus,
  VerificationStatus,
} from '../types/project';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  VERIFICATION_LABELS,
  t,
} from '../i18n/translations';
import { ConfirmDialog } from './ConfirmDialog';

interface TaskModalProps {
  open: boolean;
  lang: Language;
  task: Task | null;
  defaultStatus?: TaskStatus;
  sprints: Sprint[];
  agents: Agent[];
  files: ProjectFile[];
  allTasks: Task[];
  onClose: () => void;
  onSave: (task: Task, isNew: boolean) => void;
  onSoftDelete: (taskId: string) => void;
  onOpenHandoff?: (task: Task) => void;
}

export function TaskModal({
  open,
  lang,
  task,
  defaultStatus = 'todo',
  sprints,
  agents,
  files,
  allTasks,
  onClose,
  onSave,
  onSoftDelete,
  onOpenHandoff,
}: TaskModalProps) {
  const isNew = !task;

  const [title, setTitle] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [technicalDetails, setTechnicalDetails] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [sprintId, setSprintId] = useState(sprints[0]?.id ?? 'sprint-h2-prep');
  const [assignedAgentId, setAssignedAgentId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [completionEvidence, setCompletionEvidence] = useState('');
  const [sourceOfInfo, setSourceOfInfo] = useState('إدخال يدوي في لوحة التحكم');
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('manual');
  const [estimatedHours, setEstimatedHours] = useState<string>('2');
  const [actualHours, setActualHours] = useState<string>('0');
  const [labelsText, setLabelsText] = useState('');
  const [relatedFiles, setRelatedFiles] = useState<string[]>([]);
  const [dependencies, setDependencies] = useState<string[]>([]);
  const [criteriaText, setCriteriaText] = useState('');
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [newComment, setNewComment] = useState('');
  const [comments, setComments] = useState<Task['comments']>([]);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setConfirmDelete(false);
    if (task) {
      setTitle(task.title);
      setTitleEn(task.titleEn ?? '');
      setDescriptionAr(task.descriptionAr);
      setTechnicalDetails(task.technicalDetails ?? '');
      setStatus(task.status);
      setPriority(task.priority);
      setSprintId(task.sprintId);
      setAssignedAgentId(task.assignedAgentId ?? '');
      setDueDate(task.dueDate ?? '');
      setNextAction(task.nextAction ?? '');
      setCompletionEvidence(task.completionEvidence ?? '');
      setSourceOfInfo(task.sourceOfInfo);
      setVerificationStatus(task.verificationStatus);
      setEstimatedHours(String(task.estimatedHours ?? 0));
      setActualHours(String(task.actualHours ?? 0));
      setLabelsText(task.labels.join(', '));
      setRelatedFiles(task.relatedFiles);
      setDependencies(task.dependencies);
      setCriteriaText(task.acceptanceCriteria.join('\n'));
      setSubtasks(task.subtasks);
      setComments(task.comments);
    } else {
      const activeSprint = sprints.find((s) => s.status === 'active') ?? sprints[0];
      setTitle('');
      setTitleEn('');
      setDescriptionAr('');
      setTechnicalDetails('');
      setStatus(defaultStatus);
      setPriority('medium');
      setSprintId(activeSprint?.id ?? 'sprint-h2-prep');
      setAssignedAgentId('');
      setDueDate('');
      setNextAction('');
      setCompletionEvidence('');
      setSourceOfInfo(lang === 'ar' ? 'إدخال يدوي' : 'Manual entry');
      setVerificationStatus('manual');
      setEstimatedHours('2');
      setActualHours('0');
      setLabelsText('');
      setRelatedFiles([]);
      setDependencies([]);
      setCriteriaText('');
      setSubtasks([]);
      setComments([]);
    }
  }, [open, task, defaultStatus, sprints, lang]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(t(lang, 'يرجى إدخال عنوان المهمة.', 'Please enter a task title.'));
      return;
    }

    const now = new Date().toISOString();
    const record: Task = {
      id: task?.id ?? `task-${Date.now().toString(36)}`,
      title: title.trim(),
      titleEn: titleEn.trim() || undefined,
      descriptionAr: descriptionAr.trim() || title.trim(),
      technicalDetails: technicalDetails.trim() || undefined,
      status,
      priority,
      sprintId,
      assignedAgentId: assignedAgentId || undefined,
      createdAt: task?.createdAt ?? now,
      updatedAt: now,
      dueDate: dueDate || undefined,
      relatedFiles,
      dependencies,
      acceptanceCriteria: criteriaText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      testResults: task?.testResults ?? [],
      comments,
      completionEvidence: completionEvidence.trim() || undefined,
      sourceOfInfo: sourceOfInfo.trim() || 'Manual',
      verificationStatus,
      nextAction: nextAction.trim() || undefined,
      labels: labelsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      subtasks,
      estimatedHours: Number(estimatedHours) || 0,
      actualHours: Number(actualHours) || 0,
      isDeleted: false,
    };
    onSave(record, isNew);
    onClose();
  };

  const toggleFile = (relPath: string) => {
    setRelatedFiles((prev) =>
      prev.includes(relPath) ? prev.filter((p) => p !== relPath) : [...prev, relPath],
    );
  };

  const toggleDependency = (depId: string) => {
    setDependencies((prev) =>
      prev.includes(depId) ? prev.filter((d) => d !== depId) : [...prev, depId],
    );
  };

  const addSubtask = () => {
    if (!newSubtask.trim()) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `st-${Date.now()}`, title: newSubtask.trim(), completed: false },
    ]);
    setNewSubtask('');
  };

  const addComment = () => {
    if (!newComment.trim()) return;
    setComments((prev) => [
      ...prev,
      {
        id: `cm-${Date.now()}`,
        author: t(lang, 'مدير المشروع', 'Project Owner'),
        text: newComment.trim(),
        createdAt: new Date().toISOString(),
      },
    ]);
    setNewComment('');
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-3 sm:p-5 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/60">
            <div>
              <h2 id="task-modal-title" className="text-base font-bold text-slate-900">
                {isNew
                  ? t(lang, 'إضافة مهمة جديدة في BRAIN Studio', 'Create New Task')
                  : t(lang, 'تعديل تفاصيل المهمة', 'Edit Task Details')}
              </h2>
              {task && (
                <p className="text-xs text-slate-500 font-mono-code mt-0.5">{task.id}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, 'إغلاق', 'Close')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'عنوان المهمة (بالعربية) *', 'Task Title *')}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t(lang, 'مثال: تحسين سرعة رسم الشموع', 'e.g., Optimize chart redraws')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'العنوان بالإنجليزية (اختياري)', 'English Title (Optional)')}
                </label>
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="Optional technical English title"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'الحالة', 'Status')}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-indigo-500"
                >
                  {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {STATUS_LABELS[st][lang]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'الأولوية', 'Priority')}
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-indigo-500"
                >
                  {(Object.keys(PRIORITY_LABELS) as TaskPriority[]).map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_LABELS[p][lang]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'السبرنت', 'Sprint')}
                </label>
                <select
                  value={sprintId}
                  onChange={(e) => setSprintId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-indigo-500"
                >
                  {sprints.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'الوكيل المسؤول', 'Assigned Agent')}
                </label>
                <select
                  value={assignedAgentId}
                  onChange={(e) => setAssignedAgentId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">{t(lang, 'غير معين', 'Unassigned')}</option>
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'وصف بسيط بالعربية', 'Simple Description')}
                </label>
                <textarea
                  rows={3}
                  value={descriptionAr}
                  onChange={(e) => setDescriptionAr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'التفاصيل التقنية', 'Technical Details')}
                </label>
                <textarea
                  rows={3}
                  value={technicalDetails}
                  onChange={(e) => setTechnicalDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono-code focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'حالة التحقق', 'Verification')}
                </label>
                <select
                  value={verificationStatus}
                  onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-indigo-500"
                >
                  {(Object.keys(VERIFICATION_LABELS) as VerificationStatus[]).map((v) => (
                    <option key={v} value={v}>
                      {VERIFICATION_LABELS[v][lang]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'تاريخ الاستحقاق', 'Due Date')}
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'ساعات مقدرة', 'Est. Hours')}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs tabular-nums focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'ساعات فعلية', 'Actual Hours')}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={actualHours}
                  onChange={(e) => setActualHours(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs tabular-nums focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'الخطوة التالية المقترحة', 'Next Action')}
                </label>
                <input
                  type="text"
                  value={nextAction}
                  onChange={(e) => setNextAction(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'مصدر المعلومة والوسوم (مفصولة بفاصلة)', 'Source & Labels (comma-separated)')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={sourceOfInfo}
                    onChange={(e) => setSourceOfInfo(e.target.value)}
                    placeholder={t(lang, 'مصدر المعلومة', 'Source')}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    value={labelsText}
                    onChange={(e) => setLabelsText(e.target.value)}
                    placeholder={t(lang, 'أداء, WebView2', 'Labels')}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'معايير القبول (سطر لكل معيار)', 'Acceptance Criteria (one per line)')}
                </label>
                <textarea
                  rows={3}
                  value={criteriaText}
                  onChange={(e) => setCriteriaText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'دليل الإنجاز / الملاحظات', 'Completion Evidence')}
                </label>
                <textarea
                  rows={3}
                  value={completionEvidence}
                  onChange={(e) => setCompletionEvidence(e.target.value)}
                  placeholder={t(
                    lang,
                    'لا تعتبر المهمة مكتملة دون دليل فعلي أو مخرج اختبار موثق',
                    'Record verified output, commit hash, or test receipt',
                  )}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Related Files Selector */}
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                <span>{t(lang, 'الملفات المرتبطة', 'Related Files')}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {files.map((f) => {
                  const selected = relatedFiles.includes(f.relativePath);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleFile(f.relativePath)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-mono-code transition-colors ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {f.relativePath}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dependencies Selector */}
            {allTasks.filter((tItem) => !tItem.isDeleted && tItem.id !== task?.id).length > 0 && (
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  {t(lang, 'الاعتماديات (مهام سابقة مطلوبة)', 'Dependencies')}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {allTasks
                    .filter((tItem) => !tItem.isDeleted && tItem.id !== task?.id)
                    .map((other) => {
                      const selected = dependencies.includes(other.id);
                      return (
                        <button
                          key={other.id}
                          type="button"
                          onClick={() => toggleDependency(other.id)}
                          className={`px-2.5 py-1 rounded-lg border text-xs transition-colors ${
                            selected
                              ? 'bg-amber-50 text-amber-900 border-amber-300 font-medium'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {other.title}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Subtasks */}
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
                <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                <span>{t(lang, 'المهام الفرعية', 'Subtasks')}</span>
              </div>
              <div className="space-y-1.5 mb-2">
                {subtasks.map((st) => (
                  <div key={st.id} className="flex items-center justify-between gap-2 bg-slate-50 px-3 py-1.5 rounded-lg">
                    <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={st.completed}
                        onChange={() =>
                          setSubtasks((prev) =>
                            prev.map((item) =>
                              item.id === st.id ? { ...item, completed: !item.completed } : item,
                            ),
                          )
                        }
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      <span className={st.completed ? 'line-through text-slate-400' : ''}>
                        {st.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((item) => item.id !== st.id))}
                      aria-label="Remove subtask"
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSubtask();
                    }
                  }}
                  placeholder={t(lang, 'أضف مهمة فرعية...', 'Add subtask...')}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={addSubtask}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t(lang, 'إضافة', 'Add')}</span>
                </button>
              </div>
            </div>

            {/* Comments */}
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                <span>{t(lang, 'التعليقات والملاحظات', 'Comments & Notes')}</span>
              </div>
              <div className="space-y-1.5 mb-2">
                {comments.map((cm) => (
                  <div key={cm.id} className="bg-slate-50 px-3 py-2 rounded-lg text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700">{cm.author}</span>
                      <span>{new Date(cm.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}</span>
                    </div>
                    <p className="text-slate-700 mt-1">{cm.text}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder={t(lang, 'أضف تعليقاً أو ملاحظة...', 'Add a comment...')}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={addComment}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700"
                >
                  {t(lang, 'تعليق', 'Comment')}
                </button>
              </div>
            </div>
          </form>

          <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-200 bg-slate-50/70">
            {!isNew ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t(lang, 'حذف مؤقت', 'Soft Delete')}</span>
                </button>
                {onOpenHandoff && task && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenHandoff(task);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t(lang, 'توليد أمر للوكيل', 'AI Handoff')}</span>
                  </button>
                )}
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t(lang, 'إلغاء', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={(e) => handleSubmit(e as unknown as React.FormEvent)}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-sm"
              >
                {isNew ? t(lang, 'إنشاء المهمة', 'Create Task') : t(lang, 'حفظ التغييرات', 'Save Changes')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        lang={lang}
        title={t(lang, 'تأكيد الحذف المؤقت للمهمة', 'Confirm Soft Delete')}
        message={t(
          lang,
          'سيتم أرشفة المهمة وإخفاؤها من اللوحة مع إمكانية الاحتفاظ بسجل النشاط. هل تريد المتابعة؟',
          'This task will be soft-deleted and hidden from the board while preserving activity history. Continue?',
        )}
        confirmLabel={t(lang, 'نعم، احذف', 'Yes, Delete')}
        onConfirm={() => {
          if (task) {
            onSoftDelete(task.id);
            setConfirmDelete(false);
            onClose();
          }
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}
