import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  History,
  ShieldAlert,
  ShieldCheck,
  Pencil,
  Search,
} from 'lucide-react';
import type {
  Language,
  TaskPriority,
  TaskStatus,
  VerificationStatus,
} from '../types/project';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  VERIFICATION_LABELS,
} from '../i18n/translations';

export function TaskStatusTag({ status, lang }: { status: TaskStatus; lang: Language }) {
  const styles: Record<TaskStatus, string> = {
    backlog: 'bg-slate-100 text-slate-700 border-slate-200',
    todo: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    in_progress: 'bg-blue-50 text-blue-700 border-blue-200/80',
    review: 'bg-amber-50 text-amber-800 border-amber-200/80',
    done: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    blocked: 'bg-rose-50 text-rose-700 border-rose-200/80',
  };

  const icons: Record<TaskStatus, React.ReactNode> = {
    backlog: <Clock className="w-3 h-3" />,
    todo: <Clock className="w-3 h-3" />,
    in_progress: <Clock className="w-3 h-3" />,
    review: <Eye className="w-3 h-3" />,
    done: <CheckCircle2 className="w-3 h-3" />,
    blocked: <AlertCircle className="w-3 h-3" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap shrink-0 ${styles[status]}`}
    >
      {icons[status]}
      <span>{STATUS_LABELS[status][lang]}</span>
    </span>
  );
}

export function PriorityTag({ priority, lang }: { priority: TaskPriority; lang: Language }) {
  const styles: Record<TaskPriority, string> = {
    critical: 'bg-rose-50 text-rose-700 border-rose-200',
    high: 'bg-amber-50 text-amber-800 border-amber-200',
    medium: 'bg-sky-50 text-sky-700 border-sky-200',
    low: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap shrink-0 ${styles[priority]}`}
    >
      {priority === 'critical' && <Flame className="w-3 h-3" />}
      <span>{PRIORITY_LABELS[priority][lang]}</span>
    </span>
  );
}

export function VerificationTag({
  status,
  lang,
}: {
  status: VerificationStatus;
  lang: Language;
}) {
  const styles: Record<VerificationStatus, string> = {
    verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    historical: 'bg-violet-50 text-violet-700 border-violet-200',
    needs_verification: 'bg-amber-50 text-amber-800 border-amber-200',
    manual: 'bg-slate-100 text-slate-700 border-slate-200',
    discovered: 'bg-sky-50 text-sky-700 border-sky-200',
  };

  const icons: Record<VerificationStatus, React.ReactNode> = {
    verified: <ShieldCheck className="w-3 h-3" />,
    historical: <History className="w-3 h-3" />,
    needs_verification: <ShieldAlert className="w-3 h-3" />,
    manual: <Pencil className="w-3 h-3" />,
    discovered: <Search className="w-3 h-3" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap shrink-0 ${styles[status]}`}
    >
      {icons[status]}
      <span>{VERIFICATION_LABELS[status][lang]}</span>
    </span>
  );
}
