import { useState } from 'react';
import { Activity } from 'lucide-react';
import type { ActivityEventType, Language, ProjectData } from '../types/project';
import { t } from '../i18n/translations';
import { VerificationTag } from './StatusTag';

interface ActivityPageProps {
  lang: Language;
  data: ProjectData;
}

const EVENT_LABELS: Record<ActivityEventType, { ar: string; en: string }> = {
  task_created: { ar: 'إنشاء مهمة', en: 'Task Created' },
  task_updated: { ar: 'تحديث مهمة', en: 'Task Updated' },
  status_changed: { ar: 'تغيير حالة', en: 'Status Changed' },
  sprint_created: { ar: 'إنشاء سبرنت', en: 'Sprint Created' },
  sprint_completed: { ar: 'إتمام سبرنت', en: 'Sprint Completed' },
  file_discovered: { ar: 'تسجيل ملف', en: 'File Recorded' },
  git_checkpoint: { ar: 'نقطة حفظ Git', en: 'Git Checkpoint' },
  test_executed: { ar: 'تنفيذ اختبار', en: 'Test Executed' },
  agent_assigned: { ar: 'تعيين وكيل', en: 'Agent Assigned' },
  agent_report: { ar: 'تقرير وكيل', en: 'Agent Report' },
  decision_recorded: { ar: 'تسجيل قرار', en: 'Decision Recorded' },
  sync_event: { ar: 'حدث مزامنة', en: 'Sync Event' },
};

export function ActivityPage({ lang, data }: ActivityPageProps) {
  const [typeFilter, setTypeFilter] = useState<ActivityEventType | 'all'>('all');
  const [agentFilter, setAgentFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  const filtered = data.activities.filter((act) => {
    if (typeFilter !== 'all' && act.eventType !== typeFilter) return false;
    if (agentFilter !== 'all' && act.agentId !== agentFilter) return false;
    if (dateFilter && !act.timestamp.startsWith(dateFilter)) return false;
    return true;
  });

  const getAgentName = (id?: string) =>
    data.agents.find((a) => a.id === id)?.name ?? '—';

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {t(lang, 'سجل النشاط الدائم', 'Permanent Activity Audit Log')}
          </h2>
          <p className="text-xs text-slate-500">
            {t(
              lang,
              'تسجيل زمني متسلسل لكل التغييرات، القرارات، الاختبارات، وتعيينات الوكلاء مع مصدر الحدث.',
              'Chronological audit log of task changes, decisions, tests, agent reports, and sync events.',
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ActivityEventType | 'all')}
            aria-label={t(lang, 'تصفية بنوع الحدث', 'Filter by event type')}
            className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          >
            <option value="all">{t(lang, 'كل أنواع الأحداث', 'All Event Types')}</option>
            {(Object.keys(EVENT_LABELS) as ActivityEventType[]).map((et) => (
              <option key={et} value={et}>
                {EVENT_LABELS[et][lang]}
              </option>
            ))}
          </select>

          <select
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            aria-label={t(lang, 'تصفية بالوكيل', 'Filter by agent')}
            className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          >
            <option value="all">{t(lang, 'كل الوكلاء', 'All Agents')}</option>
            {data.agents.map((ag) => (
              <option key={ag.id} value={ag.id}>
                {ag.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label={t(lang, 'تصفية بالتاريخ', 'Filter by date')}
            className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-xs">
        {filtered.map((act) => (
          <div key={act.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                <Activity className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-bold text-slate-900">
                  {lang === 'ar' ? act.titleAr : act.titleEn}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span>{EVENT_LABELS[act.eventType][lang]}</span>
                  <span>·</span>
                  <span>{act.source}</span>
                  {act.agentId && (
                    <>
                      <span>·</span>
                      <span>{getAgentName(act.agentId)}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <VerificationTag status={act.verificationState} lang={lang} />
              <span className="text-[11px] text-slate-400 tabular-nums">
                {new Date(act.timestamp).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
              </span>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="p-10 text-center text-xs text-slate-400">
            {t(lang, 'لا توجد أحداث مطابقة.', 'No matching activity records.')}
          </div>
        )}
      </div>
    </div>
  );
}
