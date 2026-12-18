import { useEffect, useMemo, useState } from 'react';
import { Bot, Check, Copy, Sparkles, X } from 'lucide-react';
import type { Agent, Language, ProjectFile, Task } from '../types/project';
import { generateAgentHandoffPrompt } from '../utils/handoffPrompt';
import { t } from '../i18n/translations';

interface HandoffPromptModalProps {
  open: boolean;
  lang: Language;
  initialTaskId?: string;
  initialAgentId?: string;
  tasks: Task[];
  agents: Agent[];
  files: ProjectFile[];
  projectRoot: string;
  onClose: () => void;
  onCopiedPrompt?: (task: Task, agent?: Agent) => void;
}

export function HandoffPromptModal({
  open,
  lang,
  initialTaskId,
  initialAgentId,
  tasks,
  agents,
  files,
  projectRoot,
  onClose,
  onCopiedPrompt,
}: HandoffPromptModalProps) {
  const activeTasks = useMemo(() => tasks.filter((tk) => !tk.isDeleted), [tasks]);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [promptLang, setPromptLang] = useState<Language>('en');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    const defaultTask =
      activeTasks.find((tk) => tk.id === initialTaskId) ??
      activeTasks.find((tk) => tk.status !== 'done') ??
      activeTasks[0];
    setSelectedTaskId(defaultTask?.id ?? '');
    setSelectedAgentId(initialAgentId || defaultTask?.assignedAgentId || agents[0]?.id || '');
    setPromptLang(lang);
  }, [open, initialTaskId, initialAgentId, activeTasks, agents, lang]);

  const selectedTask = activeTasks.find((tk) => tk.id === selectedTaskId);
  const selectedAgent = agents.find((ag) => ag.id === selectedAgentId);

  const generatedPrompt = useMemo(() => {
    if (!selectedTask) return '';
    return generateAgentHandoffPrompt({
      task: selectedTask,
      agent: selectedAgent,
      files,
      projectRoot,
      promptLang,
    });
  }, [selectedTask, selectedAgent, files, projectRoot, promptLang]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!generatedPrompt || !selectedTask) return;
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      onCopiedPrompt?.(selectedTask, selectedAgent);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="handoff-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 id="handoff-modal-title" className="text-base font-bold text-slate-900">
                {t(lang, 'مولّد رسالة تسليم المهمة للوكيل (AI Handoff)', 'AI Agent Handoff Prompt Builder')}
              </h2>
              <p className="text-xs text-slate-500">
                {t(
                  lang,
                  'انسخ السياق الكامل والمسارات والقواعد الإلزامية لتشغيل المهمة مع أي وكيل.',
                  'Copy complete context, Windows file paths, and mandatory guardrails for your AI agent.',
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

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'المهمة المطلوبة', 'Task')}
              </label>
              <select
                value={selectedTaskId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedTaskId(nextId);
                  const found = activeTasks.find((tk) => tk.id === nextId);
                  if (found?.assignedAgentId) {
                    setSelectedAgentId(found.assignedAgentId);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              >
                {activeTasks.map((tk) => (
                  <option key={tk.id} value={tk.id}>
                    {tk.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'الوكيل المستهدف', 'Target Agent')}
              </label>
              <select
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              >
                {agents.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <Bot className="w-4 h-4 text-indigo-600" />
              <span>{t(lang, 'لغة الرسالة المولّدة:', 'Prompt Language:')}</span>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setPromptLang('ar')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  promptLang === 'ar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => setPromptLang('en')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  promptLang === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div>
            <textarea
              readOnly
              rows={13}
              dir={promptLang === 'ar' ? 'rtl' : 'ltr'}
              value={generatedPrompt}
              aria-label={t(lang, 'نص أمر التسليم المولد', 'Generated handoff prompt')}
              className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 font-mono-code text-xs text-slate-800 leading-relaxed focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50/70">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t(lang, 'إغلاق', 'Close')}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!generatedPrompt}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>
              {copied
                ? t(lang, 'تم النسخ للحافظة!', 'Copied to Clipboard!')
                : t(lang, 'نسخ رسالة التسليم', 'Copy Handoff Prompt')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
