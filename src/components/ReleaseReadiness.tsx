import { useState } from 'react';
import { Check, ChevronDown, Circle, ClipboardList, GitBranch } from 'lucide-react';
import { filterReleaseTasks, RELEASE_SNAPSHOT, RELEASE_STAGES } from '../data/releaseProgress';
import { t } from '../i18n/translations';
import type { Language, NavSection, ProjectData, Task } from '../types/project';
import { TaskStatusTag } from './StatusTag';

type Filter = 'all' | 'open' | 'closed';
interface Props {
  lang: Language;
  data: ProjectData;
  onNavigate: (section: NavSection) => void;
  onEditTask: (task: Task) => void;
}

export function ReleaseReadiness({ lang, data, onNavigate, onEditTask }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const all = filterReleaseTasks(data, 'all');
  if (!all.length) return null;
  const visible = filterReleaseTasks(data, filter);
  const searchTask = (id: string) => all.find(task => task.id === id);
  const visibleIds = new Set(visible.map(({ id }) => id));
  const next = RELEASE_STAGES.flatMap(stage => stage.taskIds)
    .map(searchTask)
    .find(task => task && task.status !== 'done' && task.status !== 'blocked' &&
      task.dependencies.every(id => data.tasks.some(entry => entry.id === id && !entry.isDeleted && entry.status === 'done')));
  const benchmark = searchTask('task-chart-webview2-performance-watch');
  const parity = searchTask('task-release-r05');
  const chart = searchTask('task-chart-perf-audit');
  const showTask = (task: Task) => (
    <button
      key={task.id}
      type="button"
      onClick={() => onEditTask(task)}
      className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm text-slate-800 hover:bg-white focus-visible:ring-2 focus-visible:ring-indigo-600"
    >
      <span className="min-w-0 break-words font-medium">{lang === 'en' ? task.titleEn ?? task.title : task.title}</span>
      <TaskStatusTag status={task.status} lang={lang} />
    </button>
  );

  return (
    <section aria-labelledby="release-title" className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-bold text-indigo-700">
            <ClipboardList className="size-4" aria-hidden="true" />{t(lang, 'BRAIN Studio · خطة الإصدار', 'BRAIN Studio · Release plan')}
          </p>
          <h2 id="release-title" className="mt-1 text-2xl font-extrabold text-slate-950">{t(lang, 'من النسخة الشغّالة للإصدار', 'From working copy to release')}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
            {t(lang, 'القبول على الجهاز غير الحفظ في Git وغير النشر. افتح كل مرحلة عشان تشوف مهامها.', 'Local acceptance, a Git commit, and a published release are separate. Open any stage to see its tasks.')}
          </p>
        </div>
        <button type="button" onClick={() => onNavigate('tasks')} className="min-h-10 rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-indigo-600">
          {t(lang, 'كل المهام', 'All tasks')}
        </button>
      </header>

      <dl className="mt-4 grid min-w-0 grid-cols-1 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 md:grid-cols-3">
        {[
          [t(lang, 'الخطوة الجاية', 'Next action'), next ? (lang === 'en' ? next.titleEn ?? next.title : next.title) : t(lang, 'راجع الاعتماديات أو حالة المهام', 'Check dependencies or task status')],
          [t(lang, 'قياس الشارت', 'Chart benchmark'), benchmark?.status === 'done'
            ? t(lang, 'مقفول بقرار المالك؛ القياس لم يُنفّذ', 'Waived by owner; not run')
            : t(lang, 'راجع حالة البند', 'See current task status')],
          [t(lang, 'اعتماد الأبحاث', 'Research readiness'), parity?.status === 'done'
            ? t(lang, 'مهمة المطابقة اتقفلت؛ راجع الدليل', 'Parity task closed; review the evidence')
            : t(lang, 'تطابق NinjaTrader الفعلي لسه مطلوب', 'Real NinjaTrader parity is still required')],
        ].map(([label, value]) => <div key={label} className="min-w-0 bg-slate-50 px-4 py-3">
          <dt className="text-sm font-semibold text-slate-600">{label}</dt>
          <dd className="mt-1 break-words text-base font-bold leading-snug text-slate-950">{value}</dd>
        </div>)}
      </dl>

      <details className="group mt-3 rounded-xl border border-slate-200 px-3 py-2">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 text-sm font-semibold text-slate-700 [&::-webkit-details-marker]:hidden">
          <GitBranch className="size-4 text-indigo-700" aria-hidden="true" />
          {t(lang, 'النسخ الثلاث · لقطة تاريخية', 'Three versions · recorded snapshot')}
          <bdi className="text-slate-500">{RELEASE_SNAPSHOT.date}</bdi><ChevronDown aria-hidden="true" className="ms-auto size-4 group-open:rotate-180" />
        </summary>
        <ul className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-3">
          <li>{t(lang, 'GitHub: الكود المنشور', 'GitHub: pushed source')} <bdi className="font-mono font-bold">{RELEASE_SNAPSHOT.remote}</bdi></li>
          <li>{t(lang, 'محفوظ محليًا', 'Committed locally')} <bdi className="font-mono font-bold">{RELEASE_SNAPSHOT.local}</bdi> · {RELEASE_SNAPSHOT.localCommits} {t(lang, 'كومِت مش مرفوع', 'unpublished commits')}</li>
          <li>{t(lang, 'شغل مفتوح', 'Working changes')} · {RELEASE_SNAPSHOT.modified} {t(lang, 'ملف متتبّع متعدّل + ملفات جديدة', 'modified tracked files + new files')}</li>
        </ul>
      </details>

      <div role="group" aria-label={t(lang, 'فلترة مهام الإصدار', 'Filter release tasks')} className="mt-4 flex flex-wrap gap-2">
        {([['all', 'الكل', 'All'], ['open', 'لسه فاضل', 'Remaining'], ['closed', 'مقفول', 'Closed']] as const).map(([key, ar, en]) => (
          <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}
            className={`min-h-10 rounded-xl border px-4 py-2 text-sm font-bold focus-visible:ring-2 focus-visible:ring-indigo-600 ${filter === key ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-indigo-50'}`}>
            {t(lang, ar, en)}
          </button>
        ))}
      </div>
      <div className="mt-2 divide-y divide-slate-200">
        {RELEASE_STAGES.map(stage => {
          const entries = stage.taskIds.map(searchTask).filter((task): task is Task => Boolean(task));
          const matches = entries.filter(task => visibleIds.has(task.id));
          if (!matches.length) return null;
          const done = entries.filter(task => task.status === 'done').length;
          return (
            <details key={stage.id + filter} open={filter !== 'all' || undefined} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg px-1 py-2.5 text-sm focus-visible:ring-2 focus-visible:ring-indigo-600 [&::-webkit-details-marker]:hidden">
                {done === entries.length ? <Check aria-hidden="true" className="size-4 shrink-0 text-emerald-700" /> : <Circle aria-hidden="true" className="size-4 shrink-0 text-indigo-600" />}
                <bdi className="font-mono font-bold text-indigo-700">{stage.id}</bdi>
                <span className="min-w-0 flex-1 font-bold text-slate-900">{t(lang, stage.ar, stage.en)}</span>
                <span className="shrink-0 font-medium text-slate-600"><bdi>{done}/{entries.length}</bdi></span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-slate-600 group-open:rotate-180" />
              </summary>
              <div className="mb-2 rounded-xl bg-slate-50 p-1">{matches.map(showTask)}</div>
            </details>
          );
        })}
        {[chart, benchmark].filter((task): task is Task => Boolean(task && visibleIds.has(task.id))).map(showTask)}
      </div>
      {!visible.length && <p role="status" className="py-4 text-sm text-slate-600">{t(lang, 'مفيش مهام في الفلتر ده.', 'No tasks match this filter.')}</p>}
    </section>
  );
}
