import {
  Activity,
  Bot,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Database,
  FlaskConical,
  FolderTree,
  GitBranch,
  Kanban,
  LayoutDashboard,
  Map,
  Settings,
  X,
} from 'lucide-react';
import type { Language, NavSection } from '../types/project';
import { NAV_LABELS, t } from '../i18n/translations';

interface SidebarProps {
  lang: Language;
  activeSection: NavSection;
  collapsed: boolean;
  mobileOpen: boolean;
  onSelectSection: (section: NavSection) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  blockedCount: number;
  pendingSyncCount: number;
}

const NAV_ORDER: { id: NavSection; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'sprint-board', icon: Kanban },
  { id: 'tasks', icon: CheckSquare },
  { id: 'roadmap', icon: Map },
  { id: 'files', icon: FolderTree },
  { id: 'agents', icon: Bot },
  { id: 'tests', icon: FlaskConical },
  { id: 'decisions', icon: GitBranch },
  { id: 'activity', icon: Activity },
  { id: 'data-sync', icon: Database },
  { id: 'settings', icon: Settings },
];

export function Sidebar({
  lang,
  activeSection,
  collapsed,
  mobileOpen,
  onSelectSection,
  onToggleCollapse,
  onCloseMobile,
  blockedCount,
  pendingSyncCount,
}: SidebarProps) {
  const isRtl = lang === 'ar';

  const navContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-white via-[#FAF9FF] to-[#EDE7FE] border-e border-indigo-100/80 select-none">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-indigo-100/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#5B5CE6] via-[#6D5DF6] to-[#8B5CF6] flex items-center justify-center text-white shadow-[0_4px_12px_rgba(99,102,241,0.3)] shrink-0">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="w-5 h-5"
              aria-hidden="true"
            >
              <path d="M9.5 4.5a3.5 3.5 0 0 0-3.5 3.5v.5A2.5 2.5 0 0 0 4 11a2.5 2.5 0 0 0 1.5 2.3V15a3.5 3.5 0 0 0 3.5 3.5h1V4.5h-.5Z" />
              <path d="M14.5 4.5a3.5 3.5 0 0 1 3.5 3.5v.5A2.5 2.5 0 0 1 20 11a2.5 2.5 0 0 1-1.5 2.3V15a3.5 3.5 0 0 1-3.5 3.5h-1V4.5h.5Z" />
              <circle cx="9" cy="10" r="1" fill="currentColor" />
              <circle cx="15" cy="10" r="1" fill="currentColor" />
            </svg>
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate tracking-tight">BRAIN Studio</div>
              <div className="text-[11px] text-slate-500 truncate">
                {t(lang, 'مركز إدارة المشروع', 'Project Control Center')}
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t(lang, 'إغلاق القائمة', 'Close navigation')}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-white/70"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Compact Navigation Links */}
      <nav aria-label={t(lang, 'التنقل الرئيسي', 'Main Navigation')} className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-0.5">
        {NAV_ORDER.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          const badgeValue =
            item.id === 'tasks' && blockedCount > 0
              ? blockedCount
              : item.id === 'data-sync' && pendingSyncCount > 0
                ? pendingSyncCount
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              aria-current={active ? 'page' : undefined}
              title={collapsed ? NAV_LABELS[item.id][lang] : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-[#6366F1] via-[#6D5DF6] to-[#8B5CF6] text-white shadow-[0_6px_16px_rgba(99,102,241,0.28)]'
                  : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
              } ${collapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-500'}`} />
              {!collapsed && (
                <span className="flex-1 text-start truncate whitespace-nowrap">
                  {NAV_LABELS[item.id][lang]}
                </span>
              )}
              {!collapsed && badgeValue !== null && (
                <span
                  className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-md font-bold ${
                    active ? 'bg-white/25 text-white' : 'bg-rose-100/90 text-rose-700'
                  }`}
                >
                  {badgeValue}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Luminous Layered Footer & Collapse Toggle */}
      <div className="p-3 border-t border-indigo-100/70 space-y-2">
        {!collapsed && (
          <div className="text-center px-2 py-2.5 rounded-2xl bg-white/55 backdrop-blur-xs border border-white/80 shadow-xs space-y-1.5">
            <div className="mx-auto w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/25 border border-indigo-200/70 flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M12 3L4 7.5L12 12L20 7.5L12 3Z" fill="currentColor" fillOpacity="0.2" />
                <path d="M4 12L12 16.5L20 12" />
                <path d="M4 16.5L12 21L20 16.5" />
              </svg>
            </div>
            <div className="text-xs font-bold text-slate-900">BRAIN Studio</div>
            <div className="text-[10.5px] text-slate-500 leading-snug">
              {t(
                lang,
                'مركز التحكم الموحد للمشروع بالكامل · NQ فيوتشرز',
                'Unified Quant Project Control Center · NQ Futures',
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={t(lang, 'طي أو توسيع القائمة الجانبية', 'Toggle sidebar')}
          className="hidden lg:flex w-full items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-white/80 hover:text-slate-800 transition-colors"
        >
          {collapsed ? (
            isRtl ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )
          ) : (
            <>
              {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span>{t(lang, 'طي القائمة', 'Collapse')}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[228px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] h-full shadow-2xl">{navContent}</aside>
        </div>
      )}
    </>
  );
}
