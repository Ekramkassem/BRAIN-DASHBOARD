import { useState } from 'react';
import { FileText, GitBranch, Plus } from 'lucide-react';
import type { Decision, DecisionStatus, Language, ProjectData, ProjectNote } from '../types/project';
import { DECISION_STATUS_LABELS, t } from '../i18n/translations';
import { VerificationTag } from './StatusTag';

interface DecisionsPageProps {
  lang: Language;
  data: ProjectData;
  onAddDecision: (decision: Decision) => void;
  onAddNote: (note: ProjectNote) => void;
}

export function DecisionsPage({ lang, data, onAddDecision, onAddNote }: DecisionsPageProps) {
  const [showDecForm, setShowDecForm] = useState(false);
  const [title, setTitle] = useState('');
  const [context, setContext] = useState('');
  const [finalDecision, setFinalDecision] = useState('');
  const [reason, setReason] = useState('');
  const [impact, setImpact] = useState('');
  const [status, setStatus] = useState<DecisionStatus>('active');
  const [filesText, setFilesText] = useState('');

  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteFiles, setNoteFiles] = useState('');

  const handleDecisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !finalDecision.trim()) return;
    onAddDecision({
      id: `dec-${Date.now().toString(36)}`,
      title: title.trim(),
      date: new Date().toISOString().slice(0, 10),
      context: context.trim() || title.trim(),
      finalDecision: finalDecision.trim(),
      reason: reason.trim(),
      impact: impact.trim(),
      relatedTaskIds: [],
      relatedFiles: filesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      status,
    });
    setTitle('');
    setContext('');
    setFinalDecision('');
    setReason('');
    setImpact('');
    setFilesText('');
    setShowDecForm(false);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    onAddNote({
      id: `note-${Date.now().toString(36)}`,
      title: noteTitle.trim(),
      content: noteContent.trim(),
      attachedFiles: noteFiles
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      updatedAt: new Date().toISOString(),
      verificationStatus: 'manual',
    });
    setNoteTitle('');
    setNoteContent('');
    setNoteFiles('');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {t(lang, 'القرارات الهندسية والتوثيق', 'Decisions & Documentation')}
          </h2>
          <p className="text-xs text-slate-500">
            {t(
              lang,
              'سجل القرارات المعمارية وقواعد البيانات مع ربط مراجع الملفات المحلية دون ادعاء قراءة محتواها.',
              'Architectural decisions and project notes with local file references (without claiming file contents).',
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDecForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          <span>{t(lang, 'تسجيل قرار جديد', 'Record Decision')}</span>
        </button>
      </div>

      {showDecForm && (
        <form
          onSubmit={handleDecisionSubmit}
          className="bg-white rounded-2xl border border-indigo-200 p-4 shadow-xs space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'عنوان القرار *', 'Decision Title *')}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'الحالة', 'Status')}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DecisionStatus)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                {(Object.keys(DECISION_STATUS_LABELS) as DecisionStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {DECISION_STATUS_LABELS[st][lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'السياق', 'Context')}
              </label>
              <textarea
                rows={2}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'القرار النهائي *', 'Final Decision *')}
              </label>
              <textarea
                rows={2}
                required
                value={finalDecision}
                onChange={(e) => setFinalDecision(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'السبب', 'Reason')}
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'الأثر', 'Impact')}
              </label>
              <input
                type="text"
                value={impact}
                onChange={(e) => setImpact(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'ملفات مرتبطة (مفصولة بفاصلة)', 'Related Files')}
              </label>
              <input
                type="text"
                value={filesText}
                onChange={(e) => setFilesText(e.target.value)}
                placeholder="app/chart.js"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono-code"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              {t(lang, 'حفظ القرار', 'Save Decision')}
            </button>
          </div>
        </form>
      )}

      {/* Decisions List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {data.decisions.map((dec) => (
          <article
            key={dec.id}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-indigo-600 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900">{dec.title}</h3>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold shrink-0">
                {DECISION_STATUS_LABELS[dec.status][lang]}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums">{dec.date}</div>
            <div className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
              <p>
                <strong className="text-slate-800">{t(lang, 'السياق:', 'Context:')}</strong> {dec.context}
              </p>
              <p className="bg-indigo-50/60 border border-indigo-100 rounded-xl p-2.5 text-slate-800">
                <strong>{t(lang, 'القرار:', 'Decision:')}</strong> {dec.finalDecision}
              </p>
              {dec.reason && (
                <p>
                  <strong className="text-slate-800">{t(lang, 'السبب:', 'Reason:')}</strong> {dec.reason}
                </p>
              )}
              {dec.impact && (
                <p>
                  <strong className="text-slate-800">{t(lang, 'الأثر:', 'Impact:')}</strong> {dec.impact}
                </p>
              )}
            </div>
            {dec.relatedFiles.length > 0 && (
              <div className="text-[11px] font-mono-code text-indigo-700 pt-1">
                {dec.relatedFiles.join(' · ')}
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Project Notes & Documentation References */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleNoteSubmit}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3"
        >
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              {t(lang, 'إضافة ملاحظة توثيقية', 'Add Project Note')}
            </h3>
          </div>
          <input
            type="text"
            required
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder={t(lang, 'عنوان الملاحظة *', 'Note title *')}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <textarea
            rows={3}
            required
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder={t(lang, 'محتوى الملاحظة...', 'Note content...')}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="text"
            value={noteFiles}
            onChange={(e) => setNoteFiles(e.target.value)}
            placeholder={t(lang, 'إرفاق مراجع ملفات محلية (مفصولة بفاصلة)', 'Attach local file paths (comma-separated)')}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono-code"
          />
          <button
            type="submit"
            className="w-full py-2 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            {t(lang, 'حفظ الملاحظة', 'Save Note')}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {data.notes.map((nt) => (
            <div key={nt.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900">{nt.title}</h4>
                <VerificationTag status={nt.verificationStatus} lang={lang} />
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{nt.content}</p>
              {nt.attachedFiles.length > 0 && (
                <div className="text-[11px] font-mono-code text-slate-500">
                  {t(lang, 'مراجع مرفقة (تتطلب البوابة للعرض):', 'Attached refs (Gateway required):')}{' '}
                  {nt.attachedFiles.join(' · ')}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
