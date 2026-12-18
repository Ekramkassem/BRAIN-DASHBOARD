import { useState } from 'react';
import { FlaskConical, History, Plus, ShieldCheck } from 'lucide-react';
import type { Language, ProjectData, TestCategory, TestRun, TestStatus } from '../types/project';
import { TEST_CATEGORY_LABELS, TEST_STATUS_LABELS, t } from '../i18n/translations';

interface TestsPageProps {
  lang: Language;
  data: ProjectData;
  onAddTestRun: (testRun: TestRun) => void;
  onUpdateTestRun: (testId: string, updates: Partial<TestRun>) => void;
}

export function TestsPage({ lang, data, onAddTestRun, onUpdateTestRun }: TestsPageProps) {
  const [categoryFilter, setCategoryFilter] = useState<TestCategory | 'all'>('all');
  const [showHistoricalOnly, setShowHistoricalOnly] = useState<'all' | 'fresh' | 'historical'>('all');
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [component, setComponent] = useState('app/chart.js');
  const [category, setCategory] = useState<TestCategory>('performance');
  const [status, setStatus] = useState<TestStatus>('passed');
  const [passedCount, setPassedCount] = useState('1');
  const [failedCount, setFailedCount] = useState('0');
  const [durationMs, setDurationMs] = useState('250');
  const [evidencePath, setEvidencePath] = useState('');
  const [gitCommit, setGitCommit] = useState('');
  const [notes, setNotes] = useState('');

  const filtered = data.tests.filter((tr) => {
    if (categoryFilter !== 'all' && tr.category !== categoryFilter) return false;
    if (showHistoricalOnly === 'fresh' && tr.isHistorical) return false;
    if (showHistoricalOnly === 'historical' && !tr.isHistorical) return false;
    return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddTestRun({
      id: `test-${Date.now().toString(36)}`,
      name: name.trim(),
      component: component.trim() || 'BRAIN Studio',
      category,
      lastExecution: new Date().toISOString(),
      status,
      durationMs: Number(durationMs) || undefined,
      passedCount: Number(passedCount) || 0,
      failedCount: Number(failedCount) || 0,
      evidencePath: evidencePath.trim() || undefined,
      gitCommit: gitCommit.trim() || undefined,
      isHistorical: false,
      notes: notes.trim() || undefined,
    });
    setName('');
    setEvidencePath('');
    setGitCommit('');
    setNotes('');
    setShowForm(false);
  };

  const statusBadgeClass = (st: TestStatus) => {
    switch (st) {
      case 'passed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'failed':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'running':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'needs_review':
        return 'bg-violet-50 text-violet-700 border-violet-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {t(lang, 'مركز الاختبارات والتحقق', 'Testing & Validation Center')}
            </h2>
            <p className="text-xs text-slate-500">
              {t(
                lang,
                'فصل واضح بين السجلات التاريخية السابقة ونتائج التشغيل الجديدة الموثقة.',
                'Visually separates historical test reports from newly verified execution receipts.',
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, 'تسجيل نتيجة اختبار حقيقية', 'Log Test Result')}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setShowHistoricalOnly('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                showHistoricalOnly === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t(lang, 'الكل', 'All')}
            </button>
            <button
              type="button"
              onClick={() => setShowHistoricalOnly('fresh')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                showHistoricalOnly === 'fresh' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t(lang, 'تشغيلات حديثة / مطلوبة', 'Current / Pending')}
            </button>
            <button
              type="button"
              onClick={() => setShowHistoricalOnly('historical')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                showHistoricalOnly === 'historical' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t(lang, 'سجلات تاريخية', 'Historical Only')}
            </button>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as TestCategory | 'all')}
            aria-label={t(lang, 'تصفية الفئة', 'Filter by test category')}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          >
            <option value="all">{t(lang, 'كل الفئات', 'All Categories')}</option>
            {(Object.keys(TEST_CATEGORY_LABELS) as TestCategory[]).map((c) => (
              <option key={c} value={c}>
                {TEST_CATEGORY_LABELS[c][lang]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-indigo-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'اسم الاختبار *', 'Test Name *')}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'المكون', 'Component')}
            </label>
            <input
              type="text"
              value={component}
              onChange={(e) => setComponent(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono-code"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'الفئة', 'Category')}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TestCategory)}
                className="w-full px-2 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                {(Object.keys(TEST_CATEGORY_LABELS) as TestCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {TEST_CATEGORY_LABELS[c][lang]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'النتيجة', 'Result')}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TestStatus)}
                className="w-full px-2 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                {(Object.keys(TEST_STATUS_LABELS) as TestStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {TEST_STATUS_LABELS[s][lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'نجاح', 'Passed')}
              </label>
              <input
                type="number"
                min="0"
                value={passedCount}
                onChange={(e) => setPassedCount(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'فشل', 'Failed')}
              </label>
              <input
                type="number"
                min="0"
                value={failedCount}
                onChange={(e) => setFailedCount(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'المدة (ms)', 'Duration ms')}
              </label>
              <input
                type="number"
                min="0"
                value={durationMs}
                onChange={(e) => setDurationMs(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'مسار التقرير / الدليل', 'Evidence Path')}
            </label>
            <input
              type="text"
              value={evidencePath}
              onChange={(e) => setEvidencePath(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono-code"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'معرف Commit / ملاحظات', 'Commit & Notes')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={gitCommit}
                onChange={(e) => setGitCommit(e.target.value)}
                placeholder="Commit"
                className="w-24 px-2 py-2 rounded-xl border border-slate-200 text-xs font-mono-code"
              />
              <button
                type="submit"
                className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                {t(lang, 'حفظ السجل', 'Save Run')}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tests Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((tr) => (
          <div
            key={tr.id}
            className={`rounded-2xl border p-4 shadow-xs space-y-2.5 ${
              tr.isHistorical
                ? 'bg-violet-50/35 border-violet-200/80'
                : 'bg-white border-slate-200/80'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    tr.isHistorical ? 'bg-violet-100 text-violet-700' : 'bg-indigo-50 text-indigo-700'
                  }`}
                >
                  {tr.isHistorical ? <History className="w-4 h-4" /> : <FlaskConical className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900">{tr.name}</h3>
                  <div className="text-[11px] text-slate-500 font-mono-code">
                    {tr.component} · {TEST_CATEGORY_LABELS[tr.category][lang]}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {tr.isHistorical ? (
                  <span className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-800 text-[10px] font-semibold">
                    {t(lang, 'سجل تاريخي', 'Historical')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                    <ShieldCheck className="w-3 h-3" />
                    <span>{t(lang, 'حالي', 'Current')}</span>
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${statusBadgeClass(
                    tr.status,
                  )}`}
                >
                  {TEST_STATUS_LABELS[tr.status][lang]}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-white/80 rounded-lg p-2 border border-slate-100">
                <div className="text-[10px] text-slate-500">{t(lang, 'ناجح / فاشل', 'Pass / Fail')}</div>
                <div className="font-bold tabular-nums text-slate-900">
                  <span className="text-emerald-700">{tr.passedCount}</span> /{' '}
                  <span className={tr.failedCount > 0 ? 'text-rose-600' : 'text-slate-500'}>
                    {tr.failedCount}
                  </span>
                </div>
              </div>
              <div className="bg-white/80 rounded-lg p-2 border border-slate-100">
                <div className="text-[10px] text-slate-500">{t(lang, 'المدة', 'Duration')}</div>
                <div className="font-bold tabular-nums text-slate-900">
                  {tr.durationMs ? `${tr.durationMs} ms` : '—'}
                </div>
              </div>
              <div className="bg-white/80 rounded-lg p-2 border border-slate-100">
                <div className="text-[10px] text-slate-500">{t(lang, 'آخر تنفيذ', 'Last Run')}</div>
                <div className="font-medium text-slate-700 truncate">
                  {tr.lastExecution
                    ? new Date(tr.lastExecution).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')
                    : t(lang, 'لم يُنفذ', 'Not run')}
                </div>
              </div>
            </div>

            {tr.notes && <p className="text-xs text-slate-600 leading-relaxed">{tr.notes}</p>}
            {tr.evidencePath && (
              <div className="text-[11px] font-mono-code text-slate-500 truncate">
                {t(lang, 'الدليل:', 'Evidence:')} {tr.evidencePath}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100/80">
              <select
                value={tr.status}
                aria-label={`Update status for ${tr.name}`}
                onChange={(e) =>
                  onUpdateTestRun(tr.id, {
                    status: e.target.value as TestStatus,
                    lastExecution: new Date().toISOString(),
                    isHistorical: false,
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
              >
                {(Object.keys(TEST_STATUS_LABELS) as TestStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {TEST_STATUS_LABELS[st][lang]}
                  </option>
                ))}
              </select>

              {tr.isHistorical && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateTestRun(tr.id, {
                      isHistorical: false,
                      lastExecution: new Date().toISOString(),
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  {t(lang, 'اعتماد كتشغيل حديث', 'Mark Freshly Verified')}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
