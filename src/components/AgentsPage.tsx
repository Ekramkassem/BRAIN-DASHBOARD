import { useState } from 'react';
import { Bot, History, ShieldAlert, Sparkles } from 'lucide-react';
import type { Language, ProjectData } from '../types/project';
import { AGENT_STATUS_LABELS, t } from '../i18n/translations';
import { VerificationTag } from './StatusTag';

interface AgentsPageProps {
  lang: Language;
  data: ProjectData;
  onAssignTask: (agentId: string, taskId: string, outcomeNote: string) => void;
  onOpenHandoff: (agentId: string, taskId?: string) => void;
}

export function AgentsPage({ lang, data, onAssignTask, onOpenHandoff }: AgentsPageProps) {
  const [selectedAgentId, setSelectedAgentId] = useState<string>(data.agents[0]?.id ?? '');
  const [assignTaskId, setAssignTaskId] = useState<string>('');
  const [outcomeNote, setOutcomeNote] = useState<string>('');

  const activeTasks = data.tasks.filter((tk) => !tk.isDeleted);
  const selectedAgent = data.agents.find((a) => a.id === selectedAgentId) ?? data.agents[0];

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent || !assignTaskId) return;
    onAssignTask(selectedAgent.id, assignTaskId, outcomeNote.trim());
    setOutcomeNote('');
  };

  return (
    <div className="space-y-4">
      <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-amber-950">
            {t(
              lang,
              'حالة اتصال الوكلاء: غير متحقق (بدون إرسال تلقائي)',
              'Agent Availability: Unverified (No Automatic Dispatch)',
            )}
          </h2>
          <p className="text-xs text-amber-900 leading-relaxed">
            {t(
              lang,
              'لا يدّعي النظام أن أي وكيل متصل أو ينفذ مهاماً حالياً ما لم تؤكد بوابة ويندوز ذلك. يمكنك تعيين المهام يدوياً وتسجيل النتائج المستلمة هنا.',
              'Agents remain marked Unverified until an actual Gateway confirms connection. Use this panel to manually assign tasks and record verified responses.',
            )}
          </p>
        </div>
      </div>

      {/* Agent Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.agents.map((ag) => {
          const currentTask = activeTasks.find((tk) => tk.id === ag.currentTaskId);
          const sprint = data.sprints.find((s) => s.id === ag.assignedSprintId);
          const completedByAgent = activeTasks.filter(
            (tk) => tk.assignedAgentId === ag.id && tk.status === 'done',
          ).length;
          const totalByAgent = activeTasks.filter((tk) => tk.assignedAgentId === ag.id).length;
          const progress = totalByAgent === 0 ? 0 : Math.round((completedByAgent / totalByAgent) * 100);
          const isSelected = selectedAgent?.id === ag.id;

          return (
            <div
              key={ag.id}
              className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all ${
                isSelected ? 'border-indigo-300 ring-2 ring-indigo-100' : 'border-slate-200/80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{ag.name}</h3>
                    <div className="text-[11px] text-slate-500">
                      {lang === 'ar' ? ag.roleAr : ag.roleEn} · {ag.provider}
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-800 whitespace-nowrap">
                  {AGENT_STATUS_LABELS[ag.connectionStatus][lang]}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 rounded-xl p-2.5">
                  <div className="text-[11px] text-slate-500">{t(lang, 'المهمة الحالية', 'Current Task')}</div>
                  <div className="font-semibold text-slate-800 truncate mt-0.5">
                    {currentTask?.title ?? t(lang, 'لا توجد مهمة', 'None')}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-2.5">
                  <div className="text-[11px] text-slate-500">{t(lang, 'السبرنت المعين', 'Sprint')}</div>
                  <div className="font-semibold text-slate-800 truncate mt-0.5">
                    {sprint?.name ?? '—'}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span>{t(lang, 'إنجاز المهام المعينة', 'Assigned Task Completion')}</span>
                  <span className="font-bold tabular-nums">
                    {completedByAgent}/{totalByAgent} ({progress}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${progress}%` }} />
                </div>
              </div>

              {ag.lastResponse && (
                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                  <span className="font-semibold text-slate-700">{t(lang, 'آخر رد مسجل:', 'Last recorded response:')} </span>
                  {ag.lastResponse}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-400">
                  {t(lang, 'حالة المراجعة:', 'Review:')}{' '}
                  <strong className="text-slate-600">{ag.reviewStatus}</strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenHandoff(ag.id, ag.currentTaskId)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-violet-200 bg-violet-50/70 text-xs font-semibold text-violet-700 hover:bg-violet-100/70"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t(lang, 'أمر التسليم', 'Handoff')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedAgentId(ag.id)}
                    className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/70"
                  >
                    {t(lang, 'تعيين / سجل الوكيل', 'Assign / History')}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Manual Assignment & Agent History */}
      {selectedAgent && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleAssignSubmit}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">
              {t(lang, `تعيين مهمة وتسجيل نتيجة لـ ${selectedAgent.name}`, `Assign Task & Log Result — ${selectedAgent.name}`)}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'اختر المهمة', 'Select Task')}
              </label>
              <select
                required
                value={assignTaskId}
                onChange={(e) => setAssignTaskId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              >
                <option value="">{t(lang, '-- اختر مهمة --', '-- Select task --')}</option>
                {activeTasks.map((tk) => (
                  <option key={tk.id} value={tk.id}>
                    {tk.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'النتيجة أو الملاحظة المستلمة (يدوي)', 'Recorded Outcome / Response Note')}
              </label>
              <textarea
                rows={3}
                value={outcomeNote}
                onChange={(e) => setOutcomeNote(e.target.value)}
                placeholder={t(
                  lang,
                  'سجل هنا ما تم استلامه من الوكيل أو نتيجة التوجيه...',
                  'Record manual response or output summary...',
                )}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 px-4 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              {t(lang, 'حفظ التعيين والنتيجة', 'Save Assignment & Result')}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                {t(lang, `سجل مهام ${selectedAgent.name}`, `Task History — ${selectedAgent.name}`)}
              </h3>
            </div>
            {selectedAgent.history.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                {t(lang, 'لا توجد سجلات مهام مكتملة بعد لهذا الوكيل.', 'No recorded task history entries yet.')}
              </p>
            ) : (
              <div className="space-y-2">
                {selectedAgent.history.map((h) => (
                  <div key={h.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{h.taskTitle}</span>
                      <VerificationTag status={h.verificationStatus} lang={lang} />
                    </div>
                    <p className="text-xs text-slate-600">{h.outcomeAr}</p>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {new Date(h.timestamp).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
