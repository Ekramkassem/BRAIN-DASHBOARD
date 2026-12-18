import { useEffect, useState } from 'react';
import { Database, X } from 'lucide-react';
import type { HistoricalSnapshot, Language } from '../types/project';
import { t } from '../i18n/translations';

interface EditSnapshotModalProps {
  open: boolean;
  lang: Language;
  snapshot: HistoricalSnapshot;
  onClose: () => void;
  onSave: (updated: HistoricalSnapshot) => void;
}

export function EditSnapshotModal({
  open,
  lang,
  snapshot,
  onClose,
  onSave,
}: EditSnapshotModalProps) {
  const [asOfDate, setAsOfDate] = useState(snapshot.asOfDate);
  const [contract, setContract] = useState(snapshot.contract);
  const [recordedPeriod, setRecordedPeriod] = useState(snapshot.recordedPeriod);
  const [importedSessions, setImportedSessions] = useState(String(snapshot.importedSessions));
  const [totalSessions, setTotalSessions] = useState(String(snapshot.totalSessions));
  const [candles, setCandles] = useState(String(snapshot.candles));
  const [trades, setTrades] = useState(String(snapshot.trades));
  const [compressedSizeMb, setCompressedSizeMb] = useState(String(snapshot.compressedSizeMb));
  const [noteAr, setNoteAr] = useState(snapshot.noteAr);

  useEffect(() => {
    if (!open) return;
    setAsOfDate(snapshot.asOfDate);
    setContract(snapshot.contract);
    setRecordedPeriod(snapshot.recordedPeriod);
    setImportedSessions(String(snapshot.importedSessions));
    setTotalSessions(String(snapshot.totalSessions));
    setCandles(String(snapshot.candles));
    setTrades(String(snapshot.trades));
    setCompressedSizeMb(String(snapshot.compressedSizeMb));
    setNoteAr(snapshot.noteAr);
  }, [open, snapshot]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...snapshot,
      asOfDate: asOfDate.trim() || snapshot.asOfDate,
      contract: contract.trim() || snapshot.contract,
      recordedPeriod: recordedPeriod.trim() || snapshot.recordedPeriod,
      importedSessions: Math.max(0, Number(importedSessions) || 0),
      totalSessions: Math.max(0, Number(totalSessions) || 0),
      candles: Math.max(0, Number(candles) || 0),
      trades: Math.max(0, Number(trades) || 0),
      compressedSizeMb: Math.max(0, Number(compressedSizeMb) || 0),
      noteAr: noteAr.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="snapshot-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-violet-600" />
            <h2 id="snapshot-modal-title" className="text-base font-bold text-slate-900">
              {t(lang, 'تحديث لقطة البيانات التاريخية (NQZ6)', 'Update Historical Data Snapshot')}
            </h2>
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

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'تاريخ اللقطة', 'Snapshot Date')}
              </label>
              <input
                type="date"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'رمز العقد', 'Contract')}
              </label>
              <input
                type="text"
                value={contract}
                onChange={(e) => setContract(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono-code"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'الحجم المضغوط (MB)', 'Compressed MB')}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={compressedSizeMb}
                onChange={(e) => setCompressedSizeMb(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'الفترة الزمنية المسجلة', 'Recorded Period')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={recordedPeriod}
              onChange={(e) => setRecordedPeriod(e.target.value)}
              placeholder="2026-09-30 → 2026-12-10"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono-code"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'جلسات مستوردة', 'Imported')}
              </label>
              <input
                type="number"
                min="0"
                value={importedSessions}
                onChange={(e) => setImportedSessions(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'إجمالي الجلسات', 'Total Sessions')}
              </label>
              <input
                type="number"
                min="0"
                value={totalSessions}
                onChange={(e) => setTotalSessions(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'الشموع', 'Candles')}
              </label>
              <input
                type="number"
                min="0"
                value={candles}
                onChange={(e) => setCandles(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'الصفقات', 'Trades')}
              </label>
              <input
                type="number"
                min="0"
                value={trades}
                onChange={(e) => setTrades(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'ملاحظة اللقطة', 'Snapshot Note')}
            </label>
            <textarea
              rows={2}
              value={noteAr}
              onChange={(e) => setNoteAr(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t(lang, 'إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              {t(lang, 'حفظ اللقطة', 'Save Snapshot')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
