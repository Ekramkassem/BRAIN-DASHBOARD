import type {
  AgentConnectionStatus,
  DecisionStatus,
  FileVerificationState,
  Language,
  NavSection,
  PhaseStatus,
  TaskPriority,
  TaskStatus,
  TestCategory,
  TestStatus,
  VerificationStatus,
} from '../types/project';

export interface GlossaryItem {
  term: string;
  arabicTitle: string;
  explanationAr: string;
  explanationEn: string;
}

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    term: 'Cache',
    arabicTitle: 'الذاكرة المؤقتة (الكاش)',
    explanationAr: 'حفظ نتيجة الحساب لاستخدامها مرة أخرى بدل إعادة الحساب من البداية.',
    explanationEn: 'Saving computed results so they can be reused instead of recalculating from scratch.',
  },
  {
    term: 'Backtest',
    arabicTitle: 'الاختبار التاريخي',
    explanationAr: 'تجربة خطة التداول على بيانات قديمة لمعرفة كيف كانت ستتصرف.',
    explanationEn: 'Simulating a trading strategy against historical market data to evaluate behavior.',
  },
  {
    term: 'Warmup',
    arabicTitle: 'التسخين المسبق للمؤشرات',
    explanationAr: 'تجهيز المؤشرات بالبيانات السابقة حتى تبدأ الحساب بشكل صحيح.',
    explanationEn: 'Pre-loading indicators with prior market bars so initial calculations are accurate.',
  },
  {
    term: 'CVD',
    arabicTitle: 'دلتا الحجم التراكمي',
    explanationAr: 'مؤشر يوضح الفرق التراكمي بين ضغط الشراء وضغط البيع.',
    explanationEn: 'Cumulative Volume Delta: tracks the running net difference between aggressive buying and selling pressure.',
  },
  {
    term: 'Sprint',
    arabicTitle: 'السبرنت (فترة العمل)',
    explanationAr: 'فترة عمل قصيرة لها مجموعة مهام وهدف محدد.',
    explanationEn: 'A focused, time-boxed work cycle with a defined set of tasks and clear objective.',
  },
  {
    term: 'Checkpoint',
    arabicTitle: 'نقطة الحفظ',
    explanationAr: 'نقطة حفظ موثقة لحالة المشروع.',
    explanationEn: 'A documented, verified snapshot of the project code and state.',
  },
  {
    term: 'H2-A',
    arabicTitle: 'مرحلة H2-A',
    explanationAr: 'اسم داخلي لمرحلة من خطة المشروع، وليس اسم تقنية مستقلة.',
    explanationEn: 'An internal roadmap milestone code for session and indicator continuity, not a standalone technology.',
  },
  {
    term: 'WebView2',
    arabicTitle: 'عارض الويب المدمج (WebView2)',
    explanationAr: 'محرك المتصفح المدمج داخل تطبيق ويندوز لعرض الشارت والواجهة.',
    explanationEn: 'Microsoft Edge Chromium runtime embedded inside the Windows desktop app to render charts and UI.',
  },
  {
    term: 'Range Bar (40-tick)',
    arabicTitle: 'شمعة المدى (40 تيك)',
    explanationAr: 'شمعة سعرية تكتمل عند تحرك السعر بمقدار 40 نقطة تيك، وقد تتكون أحياناً دون صفقة منفذة داخلها.',
    explanationEn: 'Price bar spanning 40 ticks of movement; can exist without executed trades inside the bar.',
  },
  {
    term: 'NQZ6',
    arabicTitle: 'عقد ناسداك (NQZ6)',
    explanationAr: 'رمز عقد فيوتشرز ناسداك المستحق في ديسمبر 2026؛ يجب عدم خلط عقود أشهر مختلفة أثناء التقييم.',
    explanationEn: 'NASDAQ-100 E-mini futures contract for December 2026; contract months must never be mixed during evaluation.',
  },
];

export const NAV_LABELS: Record<NavSection, { ar: string; en: string }> = {
  overview: { ar: 'نظرة عامة', en: 'Overview' },
  'sprint-board': { ar: 'لوحة السبرنتات', en: 'Sprint Board' },
  tasks: { ar: 'المهام', en: 'Tasks' },
  roadmap: { ar: 'خارطة الطريق', en: 'Roadmap' },
  files: { ar: 'الملفات', en: 'Files' },
  agents: { ar: 'الوكلاء', en: 'AI Agents' },
  tests: { ar: 'الاختبارات', en: 'Tests' },
  decisions: { ar: 'القرارات', en: 'Decisions' },
  activity: { ar: 'سجل النشاط', en: 'Activity' },
  'data-sync': { ar: 'البيانات والمزامنة', en: 'Data & Sync' },
  settings: { ar: 'الإعدادات', en: 'Settings' },
};

export const STATUS_LABELS: Record<TaskStatus, { ar: string; en: string }> = {
  backlog: { ar: 'قائمة الانتظار', en: 'Backlog' },
  todo: { ar: 'للتنفيذ', en: 'To Do' },
  in_progress: { ar: 'قيد التنفيذ', en: 'In Progress' },
  review: { ar: 'قيد المراجعة', en: 'Review' },
  done: { ar: 'مكتمل', en: 'Done' },
  blocked: { ar: 'محظور / معلق', en: 'Blocked' },
};

export const PRIORITY_LABELS: Record<TaskPriority, { ar: string; en: string }> = {
  critical: { ar: 'حرج', en: 'Critical' },
  high: { ar: 'عالٍ', en: 'High' },
  medium: { ar: 'متوسط', en: 'Medium' },
  low: { ar: 'منخفض', en: 'Low' },
};

export const VERIFICATION_LABELS: Record<VerificationStatus, { ar: string; en: string }> = {
  verified: { ar: 'موثّق ومؤكد', en: 'Verified' },
  historical: { ar: 'سجل تاريخي', en: 'Historical' },
  needs_verification: { ar: 'يحتاج تحقق', en: 'Needs Verification' },
  manual: { ar: 'إدخال يدوي', en: 'Manually Entered' },
  discovered: { ar: 'مكتشف تلقائياً', en: 'Auto Discovered' },
};

export const FILE_VERIFICATION_LABELS: Record<FileVerificationState, { ar: string; en: string }> = {
  seeded_reference: { ar: 'مرجع مسجل (يتطلب بوابة محلية)', en: 'Seeded Reference (Needs Gateway)' },
  candidate_unverified: { ar: 'مرشح للاكتشاف (غير متحقق)', en: 'Candidate (Unverified)' },
  verified_by_gateway: { ar: 'متحقق عبر البوابة المحلية', en: 'Verified by Gateway' },
  missing: { ar: 'غير موجود', en: 'Missing' },
};

export const AGENT_STATUS_LABELS: Record<AgentConnectionStatus, { ar: string; en: string }> = {
  unverified: { ar: 'غير متحقق (بدون اتصال بوابة)', en: 'Unverified (No Gateway)' },
  connected: { ar: 'متصل', en: 'Connected' },
  offline: { ar: 'غير متصل', en: 'Offline' },
};

export const TEST_STATUS_LABELS: Record<TestStatus, { ar: string; en: string }> = {
  passed: { ar: 'ناجح', en: 'Passed' },
  failed: { ar: 'فاشل', en: 'Failed' },
  running: { ar: 'قيد التشغيل', en: 'Running' },
  not_run: { ar: 'لم يُنفذ', en: 'Not Run' },
  needs_review: { ar: 'يحتاج مراجعة', en: 'Needs Review' },
};

export const TEST_CATEGORY_LABELS: Record<TestCategory, { ar: string; en: string }> = {
  regression: { ar: 'انحدار', en: 'Regression' },
  build: { ar: 'البناء', en: 'Build' },
  performance: { ar: 'الأداء', en: 'Performance' },
  indicator: { ar: 'المؤشرات', en: 'Indicator' },
  backtest: { ar: 'الاختبار التاريخي', en: 'Backtest' },
};

export const DECISION_STATUS_LABELS: Record<DecisionStatus, { ar: string; en: string }> = {
  active: { ar: 'ساري المفعول', en: 'Active' },
  historical: { ar: 'تاريخي', en: 'Historical' },
  needs_review: { ar: 'يحتاج مراجعة', en: 'Needs Review' },
  superseded: { ar: 'مستبدل', en: 'Superseded' },
};

export const PHASE_STATUS_LABELS: Record<PhaseStatus, { ar: string; en: string }> = {
  completed: { ar: 'مكتمل', en: 'Completed' },
  in_progress: { ar: 'قيد التنفيذ', en: 'In Progress' },
  next: { ar: 'التالي', en: 'Next' },
  planned: { ar: 'مخطط لها', en: 'Planned' },
};

export function t(lang: Language, ar: string, en: string): string {
  return lang === 'ar' ? ar : en;
}
