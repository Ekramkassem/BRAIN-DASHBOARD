import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  FileCode2,
  Folder,
  FolderOpen,
  FolderSearch,
  Loader2,
  Lock,
  Plus,
  Plug,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { FileVerificationState, Language, ProjectData, ProjectFile } from '../types/project';
import { FILE_VERIFICATION_LABELS, t } from '../i18n/translations';
import { supportsDirectoryPicker } from '../utils/localScanner';

interface FilesPageProps {
  lang: Language;
  data: ProjectData;
  scanningLocal: boolean;
  onAddFile: (file: ProjectFile) => void;
  onScanBrowserFolder: () => void;
  onScanFallbackFiles: (files: FileList) => void;
  onScanWindowsGateway: () => void;
  onFetchFilePreview: (file: ProjectFile) => Promise<string | undefined>;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function FilesPage({
  lang,
  data,
  scanningLocal,
  onAddFile,
  onScanBrowserFolder,
  onScanFallbackFiles,
  onScanWindowsGateway,
  onFetchFilePreview,
  onToast,
}: FilesPageProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [selectedFileId, setSelectedFileId] = useState<string>(data.files[0]?.id ?? '');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newPath, setNewPath] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [livePreviewText, setLivePreviewText] = useState<string | undefined>(undefined);
  const dirInputRef = useRef<HTMLInputElement>(null);

  const selectedFile = data.files.find((f) => f.id === selectedFileId) ?? data.files[0] ?? null;

  const fileTypes = Array.from(new Set(data.files.map((f) => f.fileType)));

  const filtered = data.files.filter((f) => {
    if (typeFilter !== 'all' && f.fileType !== typeFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (
        !f.name.toLowerCase().includes(q) &&
        !f.relativePath.toLowerCase().includes(q) &&
        !f.descriptionAr.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const folders = Array.from(new Set(filtered.map((f) => f.folder)));

  const handleCopyPath = async (file: ProjectFile) => {
    try {
      await navigator.clipboard.writeText(file.fullPath);
      setCopiedId(file.id);
      onToast('success', t(lang, 'تم نسخ المسار الكامل', 'Full Windows path copied'));
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onToast('error', t(lang, 'تعذر النسخ التلقائي', 'Failed to copy path'));
    }
  };

  const handleAddFileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRel = newPath.trim().replace(/^[/\\]+/, '');
    if (!cleanRel) return;
    const parts = cleanRel.split(/[/\\]/);
    const name = parts[parts.length - 1];
    const ext = name.includes('.') ? name.split('.').pop() || 'txt' : 'file';
    const folder = parts.length > 1 ? parts.slice(0, -1).join('/') : 'root';

    const rec: ProjectFile = {
      id: `file-${Date.now().toString(36)}`,
      name,
      relativePath: cleanRel.replace(/\\/g, '/'),
      fullPath: `${data.projectRoot}\\${cleanRel.replace(/\//g, '\\')}`,
      folder,
      fileType: ext.toLowerCase(),
      descriptionAr:
        newDesc.trim() || t(lang, 'مرجع مضاف يدوياً (غير مفحوص محلياً)', 'Manually added file reference (unverified)'),
      relatedTaskIds: [],
      verificationState: 'candidate_unverified',
    };
    onAddFile(rec);
    setSelectedFileId(rec.id);
    setNewPath('');
    setNewDesc('');
    setShowAdd(false);
  };

  const handleTriggerPreview = async (file: ProjectFile) => {
    if (file.previewSnippet) {
      setLivePreviewText(file.previewSnippet);
      setShowPreview(true);
      return;
    }
    if (!data.syncMeta.gatewayConnected) {
      onToast(
        'info',
        t(
          lang,
          'امسح المجلد من المتصفح أو شغّل بوابة ويندوز لقراءة محتوى الملف بأمان.',
          'Scan folder in browser or connect Windows Gateway to preview file contents safely.',
        ),
      );
      return;
    }
    setLoadingPreview(true);
    const content = await onFetchFilePreview(file);
    setLoadingPreview(false);
    if (content !== undefined) {
      setLivePreviewText(content);
      setShowPreview(true);
    }
  };

  const stateBadgeStyle = (state: FileVerificationState) => {
    switch (state) {
      case 'verified_by_gateway':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'candidate_unverified':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'missing':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    }
  };

  const verifiedCount = data.files.filter((f) => f.verificationState === 'verified_by_gateway').length;

  return (
    <div className="space-y-4">
      {/* Honest Browser Boundary Banner + Live Scan Controls */}
      <div
        className={`rounded-2xl border p-4 flex flex-wrap items-start justify-between gap-3 ${
          verifiedCount > 0 || data.syncMeta.gatewayConnected
            ? 'bg-emerald-50/75 border-emerald-200'
            : 'bg-amber-50/80 border-amber-200'
        }`}
      >
        <div className="flex items-start gap-3 max-w-2xl">
          {verifiedCount > 0 || data.syncMeta.gatewayConnected ? (
            <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-900">
              {verifiedCount > 0
                ? t(
                    lang,
                    `تم التحقق محلياً من ${verifiedCount} ملف في مجلد المشروع`,
                    `Locally Verified ${verifiedCount} Files in Workspace`,
                  )
                : t(
                    lang,
                    'وضع المتصفح: اختر مجلد المشروع أو اربط بوابة ويندوز للتحقق الفعلي',
                    'Browser Boundary: Select Local Folder or Connect Windows Gateway',
                  )}
            </h2>
            <p className="text-xs text-slate-700 leading-relaxed">
              {data.syncMeta.lastLocalScanAt
                ? `${t(lang, 'آخر فحص محلي:', 'Last local scan:')} ${new Date(data.syncMeta.lastLocalScanAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')} · ${
                    data.syncMeta.scanSource === 'windows_gateway'
                      ? t(lang, 'عبر بوابة ويندوز', 'via Windows Gateway')
                      : t(lang, 'عبر اختيار المجلد في المتصفح', 'via Browser Folder Scan')
                  }`
                : t(
                    lang,
                    'يمكنك الآن فحص مجلد Brain-Studio-Recovery مباشرة من المتصفح (قراءة فقط) أو عبر خادم بوابة ويندوز المحلي للتحقق من الملفات و Git.',
                    'Scan Brain-Studio-Recovery directly via Browser Folder Picker (read-only) or via the local Windows Gateway server to verify files and Git.',
                  )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={dirInputRef}
            type="file"
            webkitdirectory=""
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onScanFallbackFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />

          <button
            type="button"
            disabled={scanningLocal}
            onClick={() => {
              if (supportsDirectoryPicker()) {
                onScanBrowserFolder();
              } else {
                dirInputRef.current?.click();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
          >
            {scanningLocal ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FolderSearch className="w-3.5 h-3.5" />
            )}
            <span>{t(lang, 'فحص مجلد المشروع (المتصفح)', 'Scan Folder (Browser)')}</span>
          </button>

          {supportsDirectoryPicker() && (
            <button
              type="button"
              disabled={scanningLocal}
              onClick={() => dirInputRef.current?.click()}
              title={t(lang, 'اختيار بديل متوافق مع الإطار المضمن', 'Fallback folder selector')}
              className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {t(lang, 'اختيار بديل', 'Fallback')}
            </button>
          )}

          <button
            type="button"
            disabled={scanningLocal}
            onClick={onScanWindowsGateway}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
          >
            <Plug className="w-3.5 h-3.5" />
            <span>{t(lang, 'فحص عبر بوابة ويندوز', 'Scan via Gateway')}</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'ابحث عن ملف أو مسار...', 'Search files or paths...')}
              className="w-full ps-8 pe-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-indigo-400"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label={t(lang, 'تصفية حسب نوع الملف', 'Filter by file type')}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          >
            <option value="all">{t(lang, 'كل الأنواع', 'All Types')}</option>
            {fileTypes.map((ft) => (
              <option key={ft} value={ft}>
                .{ft}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t(lang, 'إضافة مرجع ملف', 'Add File Reference')}</span>
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddFileSubmit}
          className="bg-white rounded-2xl border border-indigo-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'المسار النسبي *', 'Relative Path *')}
            </label>
            <input
              type="text"
              required
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              placeholder="app/indicators.js"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono-code"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'الوصف', 'Description')}
            </label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-4 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            {t(lang, 'حفظ المرجع', 'Save Reference')}
          </button>
        </form>
      )}

      {/* Tree + Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Tree Panel */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3 max-h-[680px] overflow-y-auto">
          <div className="flex items-center gap-2 text-xs font-mono-code text-slate-700 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70 overflow-x-auto">
            <FolderOpen className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="truncate">{data.projectRoot}</span>
          </div>

          <div className="space-y-3">
            {folders.map((folder) => {
              const items = filtered.filter((f) => f.folder === folder);
              return (
                <div key={folder} className="space-y-1">
                  <div className="flex items-center gap-2 px-2 py-1 text-xs font-semibold text-slate-600">
                    <Folder className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono-code">
                      {folder === 'root'
                        ? '/'
                        : folder === 'docs-candidate'
                          ? t(lang, 'وثائق مرشحة (غير متحققة)', 'Candidate Docs (Unverified)')
                          : `${folder}/`}
                    </span>
                  </div>
                  <div className="space-y-1 ps-4">
                    {items.map((f) => {
                      const active = selectedFile?.id === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setSelectedFileId(f.id);
                            setLivePreviewText(f.previewSnippet);
                            setShowPreview(Boolean(f.previewSnippet));
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors ${
                            active
                              ? 'bg-indigo-50 text-indigo-900 border border-indigo-200'
                              : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileCode2 className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span className="font-mono-code font-medium truncate">{f.relativePath}</span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-medium whitespace-nowrap shrink-0 ${stateBadgeStyle(
                              f.verificationState,
                            )}`}
                          >
                            {f.verificationState === 'verified_by_gateway'
                              ? t(lang, 'متحقق', 'Verified')
                              : f.verificationState === 'missing'
                                ? t(lang, 'مفقود', 'Missing')
                                : f.verificationState === 'candidate_unverified'
                                  ? t(lang, 'غير متحقق', 'Unverified')
                                  : f.fileType.toUpperCase()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Metadata Inspector */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          {selectedFile ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-mono-code">
                    {selectedFile.relativePath}
                  </h3>
                  <div className="mt-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${stateBadgeStyle(
                        selectedFile.verificationState,
                      )}`}
                    >
                      <ShieldAlert className="w-3 h-3" />
                      <span>{FILE_VERIFICATION_LABELS[selectedFile.verificationState][lang]}</span>
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyPath(selectedFile)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0"
                >
                  {copiedId === selectedFile.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{t(lang, 'نسخ المسار', 'Copy Path')}</span>
                </button>
              </div>

              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-1">
                <div className="text-[11px] font-semibold text-slate-500">
                  {t(lang, 'المسار الكامل على ويندوز', 'Full Windows Path')}
                </div>
                <div dir="ltr" className="text-xs font-mono-code text-slate-800 break-all text-start">
                  {selectedFile.fullPath}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-700">
                  {t(lang, 'الوصف الوظيفي', 'Description')}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {lang === 'ar'
                    ? selectedFile.descriptionAr
                    : selectedFile.descriptionEn || selectedFile.descriptionAr}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 rounded-xl p-2.5">
                  <div className="text-[11px] text-slate-500">{t(lang, 'آخر فحص محلي', 'Last Scan')}</div>
                  <div className="font-medium text-slate-800 mt-0.5 truncate">
                    {selectedFile.lastScanned
                      ? new Date(selectedFile.lastScanned).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')
                      : t(lang, 'لم يُفحص بعد', 'Not scanned yet')}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-2.5">
                  <div className="text-[11px] text-slate-500">
                    {selectedFile.sizeBytes !== undefined
                      ? t(lang, 'الحجم', 'File Size')
                      : t(lang, 'حالة Git', 'Git Status')}
                  </div>
                  <div className="font-medium text-slate-800 mt-0.5 truncate">
                    {selectedFile.sizeBytes !== undefined
                      ? `${(selectedFile.sizeBytes / 1024).toFixed(1)} KB`
                      : data.syncMeta.gatewayConnected && selectedFile.gitStatus
                        ? selectedFile.gitStatus
                        : t(lang, 'يتطلب بوابة محلية', 'Requires Gateway')}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-700">
                  {t(lang, 'المهام المرتبطة', 'Related Tasks')}
                </div>
                {selectedFile.relatedTaskIds.length > 0 ? (
                  <div className="space-y-1">
                    {selectedFile.relatedTaskIds.map((tid) => {
                      const taskObj = data.tasks.find((tk) => tk.id === tid);
                      return (
                        <div
                          key={tid}
                          className="text-xs bg-slate-50 border border-slate-100 px-2.5 py-1.5 rounded-lg text-slate-800"
                        >
                          {taskObj ? (lang === 'ar' ? taskObj.title : taskObj.titleEn || taskObj.title) : tid}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    {t(lang, 'لا توجد مهام مرتبطة حالياً.', 'No linked tasks yet.')}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={loadingPreview}
                onClick={() => handleTriggerPreview(selectedFile)}
                className="w-full py-2 px-3 rounded-xl border border-indigo-200 bg-indigo-50/70 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/70 inline-flex items-center justify-center gap-1.5"
              >
                {loadingPreview ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                <span>
                  {selectedFile.previewSnippet || data.syncMeta.gatewayConnected
                    ? t(lang, 'معاينة محتوى الملف (قراءة فقط)', 'Preview File Content (Read-Only)')
                    : t(lang, 'معاينة المحتوى (يتطلب فحص المجلد أو البوابة)', 'Preview Content (Requires Scan or Gateway)')}
                </span>
              </button>

              {showPreview && (livePreviewText || selectedFile.previewSnippet) && (
                <div className="rounded-xl border border-slate-200 bg-slate-900 text-slate-100 p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{t(lang, 'معاينة محلية (قراءة فقط)', 'Read-Only Preview')}</span>
                    <button
                      type="button"
                      onClick={() => setShowPreview(false)}
                      className="text-slate-300 hover:text-white"
                    >
                      {t(lang, 'إخفاء', 'Hide')}
                    </button>
                  </div>
                  <pre
                    dir="ltr"
                    className="text-[11px] font-mono-code overflow-x-auto max-h-56 whitespace-pre-wrap break-words leading-relaxed"
                  >
                    {livePreviewText || selectedFile.previewSnippet}
                  </pre>
                </div>
              )}
            </>
          ) : (
            <div className="text-xs text-slate-400 text-center py-10">
              {t(lang, 'اختر ملفاً لعرض بياناته.', 'Select a file to inspect metadata.')}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
