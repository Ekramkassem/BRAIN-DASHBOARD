import { useState, useRef, useEffect } from 'react';
import type { User } from 'firebase/auth';
import {
  Bell,
  Cloud,
  Globe,
  HardDrive,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type {
  Decision,
  Language,
  NavSection,
  ProjectFile,
  SyncMetadata,
  Task,
} from '../types/project';
import { t } from '../i18n/translations';

interface TopHeaderProps {
  lang: Language;
  user: User | null;
  authLoading: boolean;
  syncing?: boolean;
  syncMeta: SyncMetadata;
  tasks: Task[];
  files: ProjectFile[];
  decisions: Decision[];
  onToggleLang: () => void;
  onOpenMobileMenu: () => void;
  onQuickAddTask: () => void;
  onOpenCommandPalette: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSelectSearchResult: (section: NavSection, itemId?: string) => void;
  onOpenSyncPage: () => void;
}

export function TopHeader({
  lang,
  user,
  authLoading,
  syncing = false,
  syncMeta,
  tasks,
  files,
  decisions,
  onToggleLang,
  onOpenMobileMenu,
  onQuickAddTask,
  onOpenCommandPalette,
  onSignIn,
  onSignOut,
  onSelectSearchResult,
  onOpenSyncPage,
}: TopHeaderProps) {
  const [query, setQuery] = useState('');
  const [showNotifs, setShowNotifs] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const q = query.trim().toLowerCase();
  const matchedTasks = q
    ? tasks.filter(
        (tk) =>
          !tk.isDeleted &&
          (tk.title.toLowerCase().includes(q) ||
            (tk.titleEn ?? '').toLowerCase().includes(q) ||
            tk.descriptionAr.toLowerCase().includes(q)),
      ).slice(0, 4)
    : [];
  const matchedFiles = q
    ? files.filter(
        (f) =>
          f.name.toLowerCase().includes(q) || f.relativePath.toLowerCase().includes(q),
      ).slice(0, 3)
    : [];
  const matchedDecisions = q
    ? decisions.filter((d) => d.title.toLowerCase().includes(q)).slice(0, 2)
    : [];
  const hasSearchResults =
    matchedTasks.length > 0 || matchedFiles.length > 0 || matchedDecisions.length > 0;

  const blockedTasks = tasks.filter((tk) => !tk.isDeleted && tk.status === 'blocked');
  const unverifiedFiles = files.filter((f) => f.verificationState === 'candidate_unverified');
  const alertCount = blockedTasks.length + (unverifiedFiles.length > 0 ? 1 : 0);

  const isCloudConnected = Boolean(user) && syncMeta.mode === 'cloud_firestore';

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-r from-white/95 via-[#FAF9FF]/95 to-[#F4F1FE]/90 backdrop-blur-md border-b border-indigo-100/80 px-4 lg:px-5 py-2.5">
      <div className="flex items-center justify-between gap-3 flex-wrap xl:flex-nowrap">
        {/* Left/Start: Mobile menu + Page Brand Context */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={t(lang, 'فتح القائمة', 'Open menu')}
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {t(lang, 'لوحة تحكم BRAIN Studio', 'BRAIN Studio Dashboard')}
            </h1>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span>
                {t(
                  lang,
                  'تداول كمي · NQ فيوتشرز',
                  'Quant Research · NQ Futures',
                )}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {syncing
                  ? t(lang, 'جاري المزامنة السحابية...', 'Auto-syncing...')
                  : syncMeta.lastSyncAt
                    ? `${t(lang, 'آخر مزامنة:', 'Last sync:')} ${new Date(syncMeta.lastSyncAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit' })}`
                    : t(lang, 'حفظ محلي تلقائي', 'Auto-saved locally')}
              </span>
            </div>
          </div>
        </div>

        {/* Middle: Global Search + Ctrl+K Trigger */}
        <div className="relative flex-1 min-w-[200px] max-w-md order-3 xl:order-2 w-full xl:w-auto">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(
                lang,
                'ابحث في المهام، الملفات، أو القرارات...',
                'Search tasks, files, or decisions...',
              )}
              aria-label={t(lang, 'بحث شامل في المشروع', 'Global project search')}
              className="w-full ps-9 pe-16 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t(lang, 'مسح البحث', 'Clear search')}
                className="absolute end-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title={t(lang, 'لوحة الأوامر السريعة (Ctrl+K)', 'Quick Command Palette (Ctrl+K)')}
                className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border border-slate-200 bg-white text-[10px] font-mono-code text-slate-500 hover:text-indigo-700 hover:border-indigo-300 absolute end-2"
              >
                Ctrl+K
              </button>
            )}
          </div>

          {q.length > 0 && (
            <div className="absolute top-full mt-1.5 inset-x-0 bg-white rounded-xl border border-slate-200 shadow-xl p-2 z-50 max-h-80 overflow-y-auto space-y-2">
              {!hasSearchResults ? (
                <div className="p-3 text-xs text-slate-500 text-center">
                  {t(lang, 'لا توجد نتائج مطابقة.', 'No matching records found.')}
                </div>
              ) : (
                <>
                  {matchedTasks.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">
                        {t(lang, 'المهام', 'Tasks')}
                      </div>
                      {matchedTasks.map((tk) => (
                        <button
                          key={tk.id}
                          type="button"
                          onClick={() => {
                            onSelectSearchResult('tasks', tk.id);
                            setQuery('');
                          }}
                          className="w-full text-start px-2.5 py-1.5 rounded-lg text-xs text-slate-800 hover:bg-indigo-50 flex items-center justify-between gap-2"
                        >
                          <span className="truncate font-medium">{tk.title}</span>
                          <span className="text-[11px] text-slate-400 shrink-0">{tk.status}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {matchedFiles.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">
                        {t(lang, 'الملفات', 'Files')}
                      </div>
                      {matchedFiles.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            onSelectSearchResult('files', f.id);
                            setQuery('');
                          }}
                          className="w-full text-start px-2.5 py-1.5 rounded-lg text-xs text-slate-800 hover:bg-indigo-50 flex items-center justify-between gap-2"
                        >
                          <span className="truncate font-mono-code">{f.relativePath}</span>
                          <span className="text-[11px] text-slate-400 shrink-0">{f.fileType}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {matchedDecisions.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">
                        {t(lang, 'القرارات', 'Decisions')}
                      </div>
                      {matchedDecisions.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            onSelectSearchResult('decisions', d.id);
                            setQuery('');
                          }}
                          className="w-full text-start px-2.5 py-1.5 rounded-lg text-xs text-slate-800 hover:bg-indigo-50 truncate block"
                        >
                          {d.title}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Right/End: Controls */}
        <div className="flex items-center gap-2 order-2 xl:order-3 shrink-0">
          {/* Sync Status Button */}
          <button
            type="button"
            onClick={onOpenSyncPage}
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isCloudConnected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100/70'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isCloudConnected ? <Cloud className="w-3.5 h-3.5" /> : <HardDrive className="w-3.5 h-3.5" />}
            <span>
              {isCloudConnected
                ? t(lang, 'سحابي (Firestore)', 'Cloud Sync')
                : t(lang, 'محلي (IndexedDB)', 'Local Mode')}
            </span>
          </button>

          {/* Language Switch */}
          <button
            type="button"
            onClick={onToggleLang}
            aria-label={t(lang, 'التبديل إلى الإنجليزية', 'Switch to Arabic')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-indigo-600" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setShowNotifs((v) => !v)}
              aria-label={t(lang, 'التنبيهات', 'Notifications')}
              className="relative p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {alertCount > 0 && (
                <span className="absolute -top-1 -end-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {alertCount}
                </span>
              )}
            </button>
            {showNotifs && (
              <div className="absolute end-0 top-full mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-xl p-3 z-50 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {t(lang, 'تنبيهات حالة المشروع', 'Project Alerts')}
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">{alertCount}</span>
                </div>
                {blockedTasks.map((tk) => (
                  <button
                    key={tk.id}
                    type="button"
                    onClick={() => {
                      onSelectSearchResult('tasks', tk.id);
                      setShowNotifs(false);
                    }}
                    className="w-full text-start p-2 rounded-lg bg-rose-50/80 border border-rose-100 hover:bg-rose-50 transition-colors"
                  >
                    <div className="text-xs font-semibold text-rose-800">{tk.title}</div>
                    <div className="text-[11px] text-rose-700 mt-0.5">
                      {t(lang, 'مهمة معلقة تتطلب التدخل', 'Blocked task requires action')}
                    </div>
                  </button>
                ))}
                {unverifiedFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSearchResult('files');
                      setShowNotifs(false);
                    }}
                    className="w-full text-start p-2 rounded-lg bg-amber-50/80 border border-amber-100 hover:bg-amber-50 transition-colors"
                  >
                    <div className="text-xs font-semibold text-amber-900">
                      {t(
                        lang,
                        `${unverifiedFiles.length} ملفات مرشحة بانتظار بوابة ويندوز`,
                        `${unverifiedFiles.length} candidate docs awaiting Gateway scan`,
                      )}
                    </div>
                    <div className="text-[11px] text-amber-700 mt-0.5">
                      {t(lang, 'لم يتم التحقق من وجودها الفعلي بعد', 'Existence unverified in browser mode')}
                    </div>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Auth User Menu */}
          <div className="relative" ref={userMenuRef}>
            {authLoading ? (
              <div className="w-8 h-8 rounded-lg bg-slate-100 animate-pulse" />
            ) : user ? (
              <button
                type="button"
                onClick={() => setShowUserMenu((v) => !v)}
                aria-label={t(lang, 'حساب المستخدم', 'User account')}
                className="flex items-center gap-2 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center">
                    {(user.displayName || 'U')[0]}
                  </div>
                )}
                <span className="hidden md:inline text-xs font-medium text-slate-700 max-w-[100px] truncate">
                  {user.displayName || user.email}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 text-xs font-medium text-indigo-700 hover:bg-indigo-100/70 transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t(lang, 'دخول Google', 'Sign In')}</span>
              </button>
            )}

            {showUserMenu && user && (
              <div className="absolute end-0 top-full mt-2 w-60 bg-white rounded-xl border border-slate-200 shadow-xl p-3 z-50 space-y-2">
                <div className="border-b border-slate-100 pb-2">
                  <div className="text-xs font-semibold text-slate-900 truncate">{user.displayName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onOpenSyncPage();
                    setShowUserMenu(false);
                  }}
                  className="w-full text-start px-2.5 py-1.5 rounded-lg text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <Cloud className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{t(lang, 'إعدادات المزامنة السحابية', 'Cloud Sync Settings')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    setShowUserMenu(false);
                  }}
                  className="w-full text-start px-2.5 py-1.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t(lang, 'تسجيل الخروج', 'Sign Out')}</span>
                </button>
              </div>
            )}
          </div>

          {/* Primary CTA: Quick Add Task */}
          <button
            type="button"
            onClick={onQuickAddTask}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-semibold hover:from-indigo-700 hover:to-blue-700 shadow-sm transition-all whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, 'مهمة جديدة', 'New Task')}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
