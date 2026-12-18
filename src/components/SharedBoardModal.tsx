import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, Copy, ExternalLink, Filter, Loader2, LogIn, Share2, Users, X } from 'lucide-react';
import type {
  Language,
  SharedBoardDoc,
  SharedBoardTask,
  Task,
  TaskPriority,
} from '../types/project';
import {
  createSharedBoardFromTasks,
  loadSharedBoardMeta,
  subscribeSharedBoardTasks,
  updateSharedBoardTaskStatus,
} from '../firebase/sync';
import { PRIORITY_LABELS, t } from '../i18n/translations';
import { PriorityTag } from './StatusTag';

interface SharedBoardModalProps {
  open: boolean;
  initialBoardId: string | null;
  lang: Language;
  user: User | null;
  tasks: Task[];
  onSignIn: () => void;
  onClose: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const COLS: { id: SharedBoardTask['status']; ar: string; en: string; dot: string }[] = [
  { id: 'todo', ar: 'للتنفيذ', en: 'To Do', dot: 'bg-indigo-500' },
  { id: 'in_progress', ar: 'قيد التنفيذ', en: 'In Progress', dot: 'bg-blue-500' },
  { id: 'done', ar: 'مكتمل', en: 'Done', dot: 'bg-emerald-500' },
];

export function SharedBoardModal({
  open,
  initialBoardId,
  lang,
  user,
  tasks,
  onSignIn,
  onClose,
  onToast,
}: SharedBoardModalProps) {
  const [boardId, setBoardId] = useState<string | null>(initialBoardId);
  const [boardMeta, setBoardMeta] = useState<SharedBoardDoc | null>(null);
  const [boardTasks, setBoardTasks] = useState<SharedBoardTask[]>([]);
  const [creating, setCreating] = useState(false);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [copied, setCopied] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [searchFilter, setSearchFilter] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  useEffect(() => {
    setBoardId(initialBoardId);
  }, [initialBoardId]);

  useEffect(() => {
    if (!open || !boardId || !user) return;
    let active = true;
    setLoadingBoard(true);
    loadSharedBoardMeta(boardId)
      .then((meta) => {
        if (!active) return;
        setBoardMeta(meta);
        setLoadingBoard(false);
      })
      .catch(() => {
        if (active) setLoadingBoard(false);
      });

    const unsubscribe = subscribeSharedBoardTasks(boardId, (items) => {
      if (active) setBoardTasks(items);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [open, boardId, user]);

  if (!open) return null;

  const shareUrl = boardId
    ? `${window.location.origin}${window.location.pathname}?share=${boardId}`
    : '';

  const handleCreateSharedBoard = async () => {
    if (!user) {
      onSignIn();
      return;
    }
    setCreating(true);
    try {
      const id = await createSharedBoardFromTasks(
        user.uid,
        'BRAIN Studio Collaborative Sprint Board',
        tasks,
      );
      setBoardId(id);
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('share', id);
      window.history.replaceState({}, '', nextUrl.toString());
      onToast(
        'success',
        t(lang, 'تم إنشاء رابط اللوحة المشتركة بنجاح!', 'Collaborative shareable board created!'),
      );
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : t(lang, 'تعذر إنشاء اللوحة المشتركة', 'Failed to create shared board'),
      );
    } finally {
      setCreating(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onToast('success', t(lang, 'تم نسخ رابط المشاركة', 'Shareable link copied'));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('error', t(lang, 'تعذر النسخ التلقائي', 'Could not copy automatically'));
    }
  };

  const handleMoveTask = async (taskId: string, nextStatus: SharedBoardTask['status']) => {
    if (!boardId || !user) return;
    try {
      await updateSharedBoardTaskStatus(boardId, taskId, nextStatus, user.uid);
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : t(lang, 'فشل تحديث الحالة', 'Failed to update status'),
      );
    }
  };

  const filteredTasks = boardTasks.filter((tk) => {
    if (priorityFilter !== 'all' && tk.priority !== priorityFilter) return false;
    if (searchFilter.trim() && !tk.title.toLowerCase().includes(searchFilter.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shared-board-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 id="shared-board-title" className="text-base font-bold text-slate-900">
                {t(lang, 'اللوحة المشتركة السريعة (3 أعمدة)', 'Collaborative 3-Column Shared Board')}
              </h2>
              <p className="text-xs text-slate-500">
                {t(
                  lang,
                  'شارك الرابط مع الفريق لتحديث حالة المهام معاً بشكل مباشر عبر Firestore.',
                  'Share this link with teammates to drag & update task status together in real time.',
                )}
              </p>
            </div>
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

        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          {!user ? (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-6 text-center space-y-3">
              <p className="text-sm font-medium text-slate-800">
                {t(
                  lang,
                  'يرجى تسجيل الدخول بحساب Google للوصول إلى اللوحة المشتركة وتحديث الحالات مع الفريق.',
                  'Sign in with Google to create or collaborate on a live shared board.',
                )}
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                <LogIn className="w-4 h-4" />
                <span>{t(lang, 'تسجيل الدخول بـ Google', 'Sign in with Google')}</span>
              </button>
            </div>
          ) : !boardId ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-3">
              <p className="text-sm text-slate-700">
                {t(
                  lang,
                  'أنشئ نسخة مشتركة من مهام BRAIN Studio الحالية للحصول على رابط مشاركة فوري.',
                  'Create a live shared board from your current BRAIN Studio tasks to get a shareable URL.',
                )}
              </p>
              <button
                type="button"
                onClick={handleCreateSharedBoard}
                disabled={creating}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60"
              >
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
                <span>{t(lang, 'إنشاء رابط مشاركة الآن', 'Generate Shareable Board Link')}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Share URL bar + Quick Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                  <ExternalLink className="w-4 h-4 text-indigo-600 shrink-0" />
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    aria-label={t(lang, 'رابط المشاركة', 'Shareable link')}
                    className="flex-1 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono-code text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 shrink-0"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? t(lang, 'تم النسخ', 'Copied') : t(lang, 'نسخ الرابط', 'Copy')}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="search"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder={t(lang, 'تصفية...', 'Filter...')}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs w-36"
                  />
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                  >
                    <option value="all">{t(lang, 'كل الأولويات', 'All Priorities')}</option>
                    {(Object.keys(PRIORITY_LABELS) as TaskPriority[]).map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_LABELS[p][lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {loadingBoard ? (
                <div className="py-12 flex items-center justify-center text-slate-500 text-sm gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t(lang, 'جاري تحميل اللوحة المشتركة...', 'Loading shared board...')}</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {COLS.map((col) => {
                    const colItems = filteredTasks.filter((tk) => tk.status === col.id);
                    return (
                      <div
                        key={col.id}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (draggedId) {
                            handleMoveTask(draggedId, col.id);
                            setDraggedId(null);
                          }
                        }}
                        className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 min-h-[280px] flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between px-1">
                          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                            <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                            <span>{lang === 'ar' ? col.ar : col.en}</span>
                          </div>
                          <span className="text-xs font-semibold text-slate-500 tabular-nums">
                            {colItems.length}
                          </span>
                        </div>
                        {colItems.map((tk) => (
                          <div
                            key={tk.id}
                            draggable
                            onDragStart={() => setDraggedId(tk.id)}
                            className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs space-y-2 cursor-grab active:cursor-grabbing"
                          >
                            <div className="text-xs font-semibold text-slate-900 leading-snug">
                              {tk.title}
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <PriorityTag priority={tk.priority} lang={lang} />
                              <select
                                value={tk.status}
                                aria-label={`Status for ${tk.title}`}
                                onChange={(e) =>
                                  handleMoveTask(tk.id, e.target.value as SharedBoardTask['status'])
                                }
                                className="text-[11px] border border-slate-200 rounded-md px-1.5 py-0.5 bg-slate-50"
                              >
                                {COLS.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {lang === 'ar' ? c.ar : c.en}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        ))}
                        {colItems.length === 0 && (
                          <div className="flex-1 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg p-4">
                            {t(lang, 'اسحب مهمة هنا', 'Drop task here')}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {boardMeta && (
                <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1">
                  <span>
                    {t(lang, 'معرف اللوحة:', 'Board ID:')} <code className="font-mono-code">{boardMeta.id}</code>
                  </span>
                  <span>
                    {t(lang, 'مزامنة فورية مفعّلة', 'Live Firestore updates enabled')}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
