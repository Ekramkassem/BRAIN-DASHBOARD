import { useState } from 'react';
import { BookOpen, Check, Copy, Globe, Loader2, Plug, ShieldCheck, Terminal } from 'lucide-react';
import type { Language, ProjectData } from '../types/project';
import { GLOSSARY_ITEMS, t } from '../i18n/translations';
import { WINDOWS_GATEWAY_CONTRACTS } from '../integrations/windowsGateway';

interface SettingsPageProps {
  lang: Language;
  data: ProjectData;
  gatewayUrl: string;
  autoSyncEnabled: boolean;
  testingGateway: boolean;
  onSetLang: (lang: Language) => void;
  onSaveGatewayUrl: (url: string) => void;
  onToggleAutoSync: (enabled: boolean) => void;
  onTestGatewayConnection: () => void;
  onScanGatewayNow: () => void;
}

export function SettingsPage({
  lang,
  data,
  gatewayUrl,
  autoSyncEnabled,
  testingGateway,
  onSetLang,
  onSaveGatewayUrl,
  onToggleAutoSync,
  onTestGatewayConnection,
  onScanGatewayNow,
}: SettingsPageProps) {
  const [urlDraft, setUrlDraft] = useState(gatewayUrl);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const launchCmd = `node scripts/brain-windows-gateway.mjs`;

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(launchCmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Language & Workspace Preferences */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            {t(lang, 'اللغة والاتجاه وإعدادات العرض', 'Language, Direction & Display')}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onSetLang('ar')}
              className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                lang === 'ar'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              العربية (RTL — الافتراضي)
            </button>
            <button
              type="button"
              onClick={() => onSetLang('en')}
              className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                lang === 'en'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              English (LTR)
            </button>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={autoSyncEnabled}
              onChange={(e) => onToggleAutoSync(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>{t(lang, 'مزامنة تلقائية مع Firestore عند التعديل', 'Auto-sync edits to Firestore')}</span>
          </label>
        </div>

        <div className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-1">
          <div>
            <strong>{t(lang, 'المسار المرجعي للمشروع:', 'Project Root:')}</strong>{' '}
            <code dir="ltr" className="font-mono-code">
              {data.projectRoot}
            </code>
          </div>
          <div>
            <strong>{t(lang, 'قواعد البيانات الأساسية:', 'Core Data Rules:')}</strong>{' '}
            {t(
              lang,
              'استخدام العقد الأعلى سيولة (NQZ6)، منع خلط أشهر العقود، فصل شموع 40-tick الخالية عن الشموع ذات الصفقات، وفصل الاختبارات الاصطناعية عن بيانات السوق الحقيقية.',
              'Use front/highest-liquidity contract (NQZ6), never mix contract months, separate empty 40-tick range bars from trade bars, and keep synthetic tests separate from real market data.',
            )}
          </div>
        </div>
      </section>

      {/* Windows Gateway Configuration & Live Controls */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Plug className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              {t(lang, 'بوابة ويندوز المحلية (Windows Gateway)', 'Local Windows Gateway')}
            </h2>
          </div>
          <span
            className={`px-2.5 py-1 rounded-md border text-xs font-semibold ${
              data.syncMeta.gatewayConnected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            {data.syncMeta.gatewayConnected
              ? t(lang, 'متصل ومؤكد', 'Connected & Verified')
              : t(lang, 'جاهز للربط · غير متصل حالياً', 'Contract Ready · Disconnected')}
          </span>
        </div>

        <p className="text-xs text-slate-600">
          {t(
            lang,
            'شغّل خادم القراءة فقط المرفق (scripts/brain-windows-gateway.mjs) على جهاز ويندوز لقراءة ملفات Brain-Studio-Recovery وحالة Git بأمان دون تعديل أي كود.',
            'Run the included read-only gateway script (scripts/brain-windows-gateway.mjs) on Windows to verify Brain-Studio-Recovery files and Git checkpoints safely.',
          )}
        </p>

        <div className="flex flex-wrap items-end gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-200/70">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'عنوان بوابة ويندوز (Gateway URL)', 'Gateway Base URL')}
            </label>
            <input
              type="url"
              dir="ltr"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="http://127.0.0.1:4190"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono-code"
            />
          </div>
          <button
            type="button"
            onClick={() => onSaveGatewayUrl(urlDraft)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {t(lang, 'حفظ العنوان', 'Save URL')}
          </button>
          <button
            type="button"
            disabled={testingGateway}
            onClick={() => {
              onSaveGatewayUrl(urlDraft);
              onTestGatewayConnection();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
          >
            {testingGateway && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{t(lang, 'اختبار الاتصال', 'Test Connection')}</span>
          </button>
          <button
            type="button"
            disabled={testingGateway}
            onClick={() => {
              onSaveGatewayUrl(urlDraft);
              onScanGatewayNow();
            }}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60"
          >
            {t(lang, 'فحص الملفات و Git الآن', 'Scan Files & Git')}
          </button>
        </div>

        <div className="rounded-xl bg-slate-900 text-slate-100 p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono-code" dir="ltr">
            <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{launchCmd}</span>
          </div>
          <button
            type="button"
            onClick={handleCopyCommand}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200"
          >
            {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCmd ? t(lang, 'تم النسخ', 'Copied') : t(lang, 'نسخ أمر التشغيل', 'Copy Command')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {WINDOWS_GATEWAY_CONTRACTS.map((gw) => (
            <div key={gw.id} className="rounded-xl border border-slate-200/80 p-3 bg-slate-50/50 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold font-mono-code text-slate-900">{gw.name}</span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                    data.syncMeta.gatewayConnected
                      ? 'text-emerald-700 bg-emerald-50'
                      : 'text-amber-800 bg-amber-50'
                  }`}
                >
                  {data.syncMeta.gatewayConnected
                    ? t(lang, 'جاهز', 'Ready')
                    : t(lang, 'غير متصل', 'Not Connected')}
                </span>
              </div>
              <p className="text-xs text-slate-600">{lang === 'ar' ? gw.purposeAr : gw.purposeEn}</p>
              <div dir="ltr" className="text-[11px] font-mono-code text-indigo-700 bg-white px-2 py-1 rounded border border-slate-100 text-start">
                {gw.endpointContract}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Simple Technical Glossary */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {t(lang, 'قاموس المصطلحات التقنية المبسّط', 'Simple Technical Glossary')}
            </h2>
            <p className="text-xs text-slate-500">
              {t(
                lang,
                'شرح مبسط وواضح للمصطلحات المستخدمة في مشروع BRAIN Studio.',
                'Plain-language Arabic and English explanations of BRAIN Studio terms.',
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {GLOSSARY_ITEMS.map((item) => (
            <div key={item.term} className="rounded-xl border border-slate-200/80 p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-700 font-mono-code">{item.term}</span>
                <span className="text-xs font-semibold text-slate-800">{item.arabicTitle}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {lang === 'ar' ? item.explanationAr : item.explanationEn}
              </p>
            </div>
          ))}
        </div>

        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>
            {t(
              lang,
              'جميع إعدادات اللغة تُحفظ تلقائياً في LocalStorage وتُحدّث اتجاه الصفحة RTL/LTR فوراً.',
              'Language preferences persist automatically in LocalStorage and update RTL/LTR immediately.',
            )}
          </span>
        </div>
      </section>
    </div>
  );
}
