import { useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  CloudOff,
  Download,
  HardDrive,
  Loader2,
  LogIn,
  RefreshCw,
  RotateCcw,
  Server,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { Language, ProjectData } from '../types/project';
import { exportProjectJson } from '../storage/idb';
import { validateImportPayload } from '../utils/calculations';
import { t } from '../i18n/translations';
import { ConfirmDialog } from './ConfirmDialog';

interface DataSyncPageProps {
  lang: Language;
  data: ProjectData;
  user: User | null;
  online: boolean;
  syncing: boolean;
  autoSyncEnabled: boolean;
  onToggleAutoSync: (enabled: boolean) => void;
  onSignIn: () => void;
  onPushCloudSync: () => void;
  onPullCloudSync: () => void;
  onRestoreBackup: (restored: ProjectData) => void;
  onResetSeed: () => void;
  onEditSnapshot: () => void;
  onTestGateway: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function DataSyncPage({
  lang,
  data,
  user,
  online,
  syncing,
  autoSyncEnabled,
  onToggleAutoSync,
  onSignIn,
  onPushCloudSync,
  onPullCloudSync,
  onRestoreBackup,
  onResetSeed,
  onEditSnapshot,
  onTestGateway,
  onToast,
}: DataSyncPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<ProjectData | null>(null);

  const isCloudMode = Boolean(user) && data.syncMeta.mode === 'cloud_firestore';

  const handleDownloadBackup = () => {
    const json = exportProjectJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brain-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('success', t(lang, 'تم تنزيل نسخة احتياطية بصيغة JSON.', 'JSON backup downloaded.'));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateImportPayload(parsed);
      if (!check.valid || !check.data) {
        onToast('error', check.error || t(lang, 'ملف النسخة الاحتياطية غير صالح.', 'Invalid backup JSON.'));
        return;
      }
      setPendingRestore(check.data);
    } catch {
      onToast('error', t(lang, 'تعذر قراءة ملف JSON.', 'Failed to parse JSON file.'));
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Mode Status Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {t(lang, 'وضع التشغيل الحالي', 'Active Storage Mode')}
            </span>
            {isCloudMode ? (
              <Cloud className="w-4 h-4 text-emerald-600" />
            ) : (
              <HardDrive className="w-4 h-4 text-indigo-600" />
            )}
          </div>
          <div className="text-sm font-bold text-slate-900">
            {isCloudMode
              ? t(lang, 'الوضع السحابي المتصل (Firestore + IndexedDB)', 'Connected Cloud Mode (Firestore + IndexedDB)')
              : t(lang, 'الوضع المحلي (IndexedDB فقط)', 'Local Mode (IndexedDB Only)')}
          </div>
          <div className="text-[11px] text-slate-500">
            {t(lang, 'إصدار المخطط:', 'Schema Version:')} v{data.schemaVersion}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {t(lang, 'حالة الاتصال بالشبكة', 'Network Connectivity')}
            </span>
            {online ? (
              <Wifi className="w-4 h-4 text-emerald-600" />
            ) : (
              <WifiOff className="w-4 h-4 text-amber-600" />
            )}
          </div>
          <div className="text-sm font-bold text-slate-900">
            {online ? t(lang, 'متصل بالإنترنت', 'Online') : t(lang, 'غير متصل (وضع العمل المحلي)', 'Offline (Local-First Active)')}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            {t(lang, 'طابور الانتظار:', 'Pending Queue:')} {data.syncQueue.length}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {t(lang, 'آخر مزامنة ناجحة', 'Last Successful Sync')}
            </span>
            <RefreshCw className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-sm font-bold text-slate-900 tabular-nums">
            {data.syncMeta.lastSyncAt
              ? new Date(data.syncMeta.lastSyncAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')
              : t(lang, 'لم تتم مزامنة سحابية بعد', 'Not synced to cloud yet')}
          </div>
          <div className="text-[11px] text-slate-500">
            {t(lang, 'يتم الحفظ تلقائياً في المتصفح عند كل تعديل', 'Auto-saved in IndexedDB on every edit')}
          </div>
        </div>
      </div>

      {/* Firebase Cloud Sync + Cloudflare Architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cloud className="w-5 h-5 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">
                {t(lang, 'المزامنة السحابية عبر Firebase Firestore', 'Firebase Firestore Cloud Sync')}
              </h2>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                user ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {user ? t(lang, 'مصادق عليه', 'Authenticated') : t(lang, 'غير مسجل', 'Signed Out')}
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {t(
              lang,
              'سجّل الدخول بحساب Google لمزامنة مهام BRAIN Studio والسبرنتات والقرارات بأمان إلى Firestore ومشاركة لوحات العمل مع الفريق.',
              'Sign in with Google to sync your BRAIN Studio workspace securely to Firestore and share live boards with teammates.',
            )}
          </p>

          {!user ? (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              <LogIn className="w-4 h-4" />
              <span>{t(lang, 'تسجيل الدخول بـ Google وتفعيل المزامنة', 'Sign in with Google to Enable Cloud Sync')}</span>
            </button>
          ) : (
            <div className="space-y-3">
              <div className="text-xs bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong>{t(lang, 'الحساب المتصل:', 'Connected Account:')}</strong> {user.email}
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={autoSyncEnabled}
                    onChange={(e) => onToggleAutoSync(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>{t(lang, 'مزامنة تلقائية للتعديلات', 'Auto-Sync Edits')}</span>
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={syncing || !online}
                  onClick={onPushCloudSync}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60"
                >
                  {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>{t(lang, 'رفع ومزامنة الآن (Push)', 'Sync Now (Push to Cloud)')}</span>
                </button>
                <button
                  type="button"
                  disabled={syncing || !online}
                  onClick={onPullCloudSync}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>{t(lang, 'جلب من السحابة (Pull)', 'Pull from Cloud')}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Cloudflare Workers + D1 SyncAdapter */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Server className="w-5 h-5 text-slate-600" />
              <h2 className="text-sm font-bold text-slate-900">
                {t(lang, 'محول Cloudflare Workers + D1 (مستقبلي)', 'Cloudflare Workers + D1 SyncAdapter')}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
              <CloudOff className="w-3 h-3" />
              <span>{t(lang, 'غير مهيأ', 'Not Configured')}</span>
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t(
              lang,
              'الواجهة البرمجية SyncAdapter جاهزة للربط مع Personal AI Gateway عبر Cloudflare Workers وقاعدة بيانات D1 دون تخزين أي مفاتيح سرية في المتصفح.',
              'Provider-independent SyncAdapter contract is prepared for future Cloudflare Workers + D1 integration via Personal AI Gateway. No endpoints or secrets are hardcoded.',
            )}
          </p>
          <div className="text-[11px] font-mono-code bg-slate-50 border border-slate-200/70 rounded-xl p-3 text-slate-600 space-y-1">
            <div>Adapter: CloudflareD1SyncAdapter (implements SyncAdapter)</div>
            <div>Status: Disconnected · No production endpoint configured</div>
            <div>Conflict Policy: UpdatedAt timestamp + pending SyncQueue retry</div>
          </div>
        </section>
      </div>

      {/* Backup & Restore */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {t(lang, 'النسخ الاحتياطي والاستعادة (JSON)', 'Backup & Restore (JSON)')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t(
              lang,
              'صدّر جميع سجلات المشروع إلى ملف JSON أو استعد نسخة سابقة مع التحقق من سلامة البنية.',
              'Download a complete JSON snapshot of IndexedDB records or restore from a validated backup.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
            <span>{t(lang, 'تنزيل نسخة احتياطية (JSON)', 'Download JSON Backup')}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="w-4 h-4" />
            <span>{t(lang, 'استعادة من ملف JSON', 'Restore from Backup')}</span>
          </button>

          <button
            type="button"
            onClick={onEditSnapshot}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-violet-200 bg-violet-50/70 text-xs font-semibold text-violet-800 hover:bg-violet-100/70"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t(lang, 'تحديث لقطة NQZ6 التاريخية', 'Edit Historical NQZ6 Snapshot')}</span>
          </button>

          <button
            type="button"
            onClick={onTestGateway}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50/70 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/70"
          >
            <Server className="w-4 h-4" />
            <span>{t(lang, 'فحص اتصال بوابة ويندوز', 'Test Windows Gateway')}</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50/70 text-xs font-semibold text-rose-700 hover:bg-rose-100/70"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t(lang, 'إعادة ضبط البيانات التأسيسية', 'Reset to Initial Seed')}</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        lang={lang}
        title={t(lang, 'إعادة ضبط بيانات BRAIN Studio', 'Reset Workspace to Initial Seed')}
        message={t(
          lang,
          'سيتم استبدال التعديلات المحلية الحالية ببيانات البداية التاريخية للمشروع. يُنصح بتنزيل نسخة احتياطية أولاً.',
          'This will replace your current local data with the initial BRAIN Studio seed dataset. Download a backup first if needed.',
        )}
        onConfirm={() => {
          onResetSeed();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingRestore)}
        lang={lang}
        danger={false}
        title={t(lang, 'تأكيد استعادة النسخة الاحتياطية', 'Confirm Backup Restore')}
        message={t(
          lang,
          `سيتم استعادة ${pendingRestore?.tasks.length ?? 0} مهمة و ${pendingRestore?.sprints.length ?? 0} سبرنت. هل تريد المتابعة؟`,
          `This will restore ${pendingRestore?.tasks.length ?? 0} tasks and ${pendingRestore?.sprints.length ?? 0} sprints. Continue?`,
        )}
        onConfirm={() => {
          if (pendingRestore) {
            onRestoreBackup(pendingRestore);
            setPendingRestore(null);
          }
        }}
        onCancel={() => setPendingRestore(null)}
      />
    </div>
  );
}
