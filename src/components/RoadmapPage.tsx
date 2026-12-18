import { useState } from 'react';
import { CheckSquare, Info, Plus, Square } from 'lucide-react';
import type { Language, PhaseStatus, ProjectData, RoadmapPhase } from '../types/project';
import { calculatePhaseProgress } from '../utils/calculations';
import { PHASE_STATUS_LABELS, t } from '../i18n/translations';
import { VerificationTag } from './StatusTag';

interface RoadmapPageProps {
  lang: Language;
  data: ProjectData;
  onToggleMilestone: (phaseId: string, milestoneId: string) => void;
  onAddMilestone: (phaseId: string, titleAr: string) => void;
  onAddPhase: (phase: RoadmapPhase) => void;
  onUpdatePhaseStatus: (phaseId: string, status: PhaseStatus) => void;
}

export function RoadmapPage({
  lang,
  data,
  onToggleMilestone,
  onAddMilestone,
  onAddPhase,
  onUpdatePhaseStatus,
}: RoadmapPageProps) {
  const [newMilestoneInputs, setNewMilestoneInputs] = useState<Record<string, string>>({});
  const [showNewPhase, setShowNewPhase] = useState(false);
  const [phaseCode, setPhaseCode] = useState('PHASE 5');
  const [phaseTitle, setPhaseTitle] = useState('');
  const [phaseDesc, setPhaseDesc] = useState('');

  const sortedPhases = data.phases.slice().sort((a, b) => a.order - b.order);

  const handleAddPhaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phaseTitle.trim()) return;
    onAddPhase({
      id: `phase-${Date.now().toString(36)}`,
      code: phaseCode.trim() || `PHASE ${sortedPhases.length}`,
      titleAr: phaseTitle.trim(),
      descriptionAr: phaseDesc.trim() || phaseTitle.trim(),
      status: 'planned',
      order: sortedPhases.length,
      milestones: [],
      updatedAt: new Date().toISOString(),
    });
    setPhaseTitle('');
    setPhaseDesc('');
    setShowNewPhase(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {t(lang, 'خارطة الطريق والمراحل (Phases 0–4)', 'BRAIN Studio Project Roadmap')}
          </h2>
          <p className="text-xs text-slate-500">
            {t(
              lang,
              'تسلسل التنفيذ من الجرد وحفظ الوضع الحالي وصولاً إلى تحسين الشارت والكاش واستمرارية H2-A.',
              'Execution sequence from inventory & preservation through Chart Performance, Backtest Cache, and H2-A Continuity.',
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewPhase((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          <span>{t(lang, 'إضافة مرحلة جديدة', 'Add Phase')}</span>
        </button>
      </div>

      {showNewPhase && (
        <form
          onSubmit={handleAddPhaseSubmit}
          className="bg-white rounded-2xl border border-indigo-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'رمز المرحلة', 'Phase Code')}
            </label>
            <input
              type="text"
              value={phaseCode}
              onChange={(e) => setPhaseCode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono-code"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'عنوان المرحلة *', 'Phase Title *')}
            </label>
            <input
              type="text"
              required
              value={phaseTitle}
              onChange={(e) => setPhaseTitle(e.target.value)}
              placeholder={t(lang, 'مثال: إطلاق البوابة المحلية', 'e.g., Local Gateway Rollout')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'الوصف', 'Description')}
            </label>
            <input
              type="text"
              value={phaseDesc}
              onChange={(e) => setPhaseDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              {t(lang, 'حفظ المرحلة', 'Save Phase')}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {sortedPhases.map((phase) => {
          const prog = calculatePhaseProgress(phase);
          const isH2A = phase.id === 'phase-3';
          const isPhase1 = phase.id === 'phase-1';

          return (
            <section
              key={phase.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 max-w-3xl">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-xs font-bold text-indigo-700 font-mono-code bg-indigo-50 px-2.5 py-0.5 rounded-md">
                      {phase.code}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">
                      {lang === 'ar' ? phase.titleAr : phase.titleEn || phase.titleAr}
                    </h3>
                    {isPhase1 && (
                      <span className="text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md">
                        {t(lang, 'أولوية التطوير القصوى', 'Highest Dev Priority')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === 'ar'
                      ? phase.descriptionAr
                      : phase.descriptionEn || phase.descriptionAr}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-end">
                    <div className="text-sm font-bold text-slate-900 tabular-nums">{prog.pct}%</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {prog.completed} / {prog.total}
                    </div>
                  </div>
                  <select
                    value={phase.status}
                    aria-label={`Status for ${phase.code}`}
                    onChange={(e) => onUpdatePhaseStatus(phase.id, e.target.value as PhaseStatus)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium"
                  >
                    {(Object.keys(PHASE_STATUS_LABELS) as PhaseStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {PHASE_STATUS_LABELS[st][lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    phase.status === 'completed' ? 'bg-emerald-500' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${prog.pct}%` }}
                />
              </div>

              {isH2A && (
                <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3 text-xs text-indigo-950 flex items-start gap-2">
                  <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>{t(lang, 'شرح مبسط لمرحلة H2-A:', 'Plain-language H2-A summary:')}</strong>{' '}
                    {t(
                      lang,
                      'التأكد من استمرار بيانات السوق والمؤشرات (مثل EMA و CVD) بسلاسة من جلسة تداول إلى أخرى دون فقدان حالتها أو تكرار حسابها. ويجب مطابقة المواصفة الدقيقة مع وثائق المشروع المحلية قبل التنفيذ.',
                      'Ensure market data and indicators (EMA, CVD) continue cleanly from one trading session to the next without losing or duplicating state. Exact specs must be verified against local project docs before coding.',
                    )}
                  </div>
                </div>
              )}

              {/* Milestones List */}
              <div className="space-y-2">
                {phase.milestones.map((ms) => (
                  <div
                    key={ms.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleMilestone(phase.id, ms.id)}
                      className="flex items-center gap-2.5 text-start flex-1 min-w-0"
                    >
                      {ms.completed ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span
                        className={`text-xs ${
                          ms.completed ? 'line-through text-slate-400' : 'text-slate-800 font-medium'
                        }`}
                      >
                        {lang === 'ar' ? ms.titleAr : ms.titleEn || ms.titleAr}
                      </span>
                    </button>
                    <VerificationTag status={ms.verificationStatus} lang={lang} />
                  </div>
                ))}
              </div>

              {/* Add Milestone */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newMilestoneInputs[phase.id] ?? ''}
                  onChange={(e) =>
                    setNewMilestoneInputs((prev) => ({ ...prev, [phase.id]: e.target.value }))
                  }
                  placeholder={t(lang, 'أضف نقطة إنجاز جديدة لهذه المرحلة...', 'Add milestone to this phase...')}
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = (newMilestoneInputs[phase.id] ?? '').trim();
                    if (!val) return;
                    onAddMilestone(phase.id, val);
                    setNewMilestoneInputs((prev) => ({ ...prev, [phase.id]: '' }));
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t(lang, 'إضافة', 'Add')}</span>
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
