import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Cloud,
  Command,
  FileCode2,
  FolderSearch,
  Globe,
  HardDriveUpload,
  LayoutGrid,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  Decision,
  Language,
  NavSection,
  ProjectFile,
  Task,
} from '../types/project';
import { NAV_LABELS, t } from '../i18n/translations';

interface CommandItem {
  id: string;
  group: 'action' | 'nav' | 'task' | 'file' | 'decision';
  label: string;
  subtitle?: string;
  icon: 'action' | 'nav' | 'task' | 'file' | 'handoff' | 'scan' | 'sync' | 'lang';
  onSelect: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  lang: Language;
  tasks: Task[];
  files: ProjectFile[];
  decisions: Decision[];
  onClose: () => void;
  onNavigate: (section: NavSection) => void;
  onSelectTask: (task: Task) => void;
  onQuickAddTask: () => void;
  onOpenHandoff: () => void;
  onTriggerFolderScan: () => void;
  onPushSync: () => void;
  onToggleLang: () => void;
}

export function CommandPaletteModal({
  open,
  lang,
  tasks,
  files,
  decisions,
  onClose,
  onNavigate,
  onSelectTask,
  onQuickAddTask,
  onOpenHandoff,
  onTriggerFolderScan,
  onPushSync,
  onToggleLang,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();

    const quickActions: CommandItem[] = [
      {
        id: 'act-new-task',
        group: 'action',
        label: t(lang, 'إنشاء مهمة جديدة', 'Create New Task'),
        subtitle: t(lang, 'فتح نموذج إضافة مهمة', 'Open new task dialog'),
        icon: 'action',
        onSelect: () => {
          onClose();
          onQuickAddTask();
        },
      },
      {
        id: 'act-handoff',
        group: 'action',
        label: t(lang, 'توليد أمر تسليم لوكيل AI', 'Generate AI Agent Handoff Prompt'),
        subtitle: 'ChatGPT / Gemini / Hydrogen 1 & 2',
        icon: 'handoff',
        onSelect: () => {
          onClose();
          onOpenHandoff();
        },
      },
      {
        id: 'act-scan-folder',
        group: 'action',
        label: t(lang, 'فحص مجلد المشروع المحلي (Browser Picker)', 'Scan Local Project Folder'),
        subtitle: 'Brain-Studio-Recovery',
        icon: 'scan',
        onSelect: () => {
          onClose();
          onTriggerFolderScan();
        },
      },
      {
        id: 'act-sync',
        group: 'action',
        label: t(lang, 'مزامنة فورية مع Firestore', 'Sync Workspace to Firestore Now'),
        subtitle: 'Cloud Push',
        icon: 'sync',
        onSelect: () => {
          onClose();
          onPushSync();
        },
      },
      {
        id: 'act-lang',
        group: 'action',
        label: t(lang, 'التبديل إلى الإنجليزية (LTR)', 'Switch Language to Arabic (RTL)'),
        subtitle: lang === 'ar' ? 'EN' : 'العربية',
        icon: 'lang',
        onSelect: () => {
          onClose();
          onToggleLang();
        },
      },
    ];

    const navItems: CommandItem[] = (Object.keys(NAV_LABELS) as NavSection[]).map((sec) => ({
      id: `nav-${sec}`,
      group: 'nav',
      label: `${t(lang, 'انتقال إلى:', 'Go to:')} ${NAV_LABELS[sec][lang]}`,
      subtitle: NAV_LABELS[sec][lang === 'ar' ? 'en' : 'ar'],
      icon: 'nav',
      onSelect: () => {
        onNavigate(sec);
        onClose();
      },
    }));

    const taskItems: CommandItem[] = tasks
      .filter((tk) => !tk.isDeleted)
      .map((tk) => ({
        id: `tk-${tk.id}`,
        group: 'task',
        label: tk.title,
        subtitle: `${tk.priority} · ${tk.status}${tk.titleEn ? ` · ${tk.titleEn}` : ''}`,
        icon: 'task',
        onSelect: () => {
          onClose();
          onSelectTask(tk);
        },
      }));

    const fileItems: CommandItem[] = files.slice(0, 40).map((f) => ({
      id: `fl-${f.id}`,
      group: 'file',
      label: f.relativePath,
      subtitle: f.fullPath,
      icon: 'file',
      onSelect: () => {
        onNavigate('files');
        onClose();
      },
    }));

    const decItems: CommandItem[] = decisions.map((d) => ({
      id: `dc-${d.id}`,
      group: 'decision',
      label: d.title,
      subtitle: d.date,
      icon: 'nav',
      onSelect: () => {
        onNavigate('decisions');
        onClose();
      },
    }));

    const all = [...quickActions, ...navItems, ...taskItems, ...fileItems, ...decItems];
    if (!q) {
      return [...quickActions, ...navItems.slice(0, 6), ...taskItems.slice(0, 4)];
    }
    return all
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          (item.subtitle ?? '').toLowerCase().includes(q),
      )
      .slice(0, 14);
  }, [
    query,
    lang,
    tasks,
    files,
    decisions,
    onClose,
    onQuickAddTask,
    onOpenHandoff,
    onTriggerFolderScan,
    onPushSync,
    onToggleLang,
    onNavigate,
    onSelectTask,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const renderIcon = (kind: CommandItem['icon']) => {
    switch (kind) {
      case 'action':
        return <Plus className="w-4 h-4 text-indigo-600" />;
      case 'handoff':
        return <Bot className="w-4 h-4 text-violet-600" />;
      case 'scan':
        return <FolderSearch className="w-4 h-4 text-emerald-600" />;
      case 'sync':
        return <Cloud className="w-4 h-4 text-blue-600" />;
      case 'lang':
        return <Globe className="w-4 h-4 text-indigo-600" />;
      case 'file':
        return <FileCode2 className="w-4 h-4 text-slate-500" />;
      case 'task':
        return <Sparkles className="w-4 h-4 text-amber-600" />;
      default:
        return <LayoutGrid className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 backdrop-blur-[1px] pt-16 sm:pt-24 p-3"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'لوحة الأوامر السريعة', 'Quick Command Palette')}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col"
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => (items.length === 0 ? 0 : (prev + 1) % items.length));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  items.length === 0 ? 0 : (prev - 1 + items.length) % items.length,
                );
              } else if (e.key === 'Enter' && items[activeIndex]) {
                e.preventDefault();
                items[activeIndex].onSelect();
              }
            }}
            placeholder={t(
              lang,
              'اكتب أمراً، اسم صفحة، مهمة، أو مسار ملف...',
              'Type a command, page, task, or file path...',
            )}
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'إغلاق', 'Close')}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              {t(lang, 'لا توجد أوامر أو نتائج مطابقة.', 'No matching commands or records.')}
            </div>
          ) : (
            items.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  className={`w-full text-start px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${
                    active ? 'bg-indigo-50 text-indigo-950' : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="shrink-0">{renderIcon(item.icon)}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.label}</div>
                      {item.subtitle && (
                        <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono-code text-slate-400 uppercase shrink-0">
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <Command className="w-3.5 h-3.5" />
            <span>{t(lang, 'استخدم ↑ ↓ للتنقل و Enter للتنفيذ', 'Use ↑ ↓ to navigate, Enter to run')}</span>
          </div>
          <span dir="ltr" className="font-mono-code">
            Ctrl+K · Esc
          </span>
        </div>
      </div>
    </div>
  );
}
