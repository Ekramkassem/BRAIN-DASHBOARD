import type { Agent, Language, ProjectFile, Task } from '../types/project';

export interface HandoffPromptParams {
  task: Task;
  agent?: Agent;
  files: ProjectFile[];
  projectRoot: string;
  promptLang: Language;
}

export function generateAgentHandoffPrompt({
  task,
  agent,
  files,
  projectRoot,
  promptLang,
}: HandoffPromptParams): string {
  const normalizedRoot = projectRoot.replace(/[\\/]+$/, '');
  const resolvedFiles = task.relatedFiles.map((rel) => {
    const found = files.find((f) => f.relativePath === rel);
    return found ? `${rel} (${found.fullPath})` : `${rel} (${normalizedRoot}\\${rel.replace(/\//g, '\\')})`;
  });

  const openSubtasks = task.subtasks.filter((s) => !s.completed);

  if (promptLang === 'ar') {
    const lines: string[] = [
      `# تسليم مهمة في مشروع BRAIN Studio`,
      `الوكيل المستهدف: ${agent ? `${agent.name} (${agent.roleAr})` : 'غير محدد'}`,
      `معرف المهمة: ${task.id}`,
      `العنوان: ${task.title}${task.titleEn ? ` — ${task.titleEn}` : ''}`,
      `الأولوية: ${task.priority} | الحالة الحالية: ${task.status}`,
      `مسار المشروع على ويندوز: ${normalizedRoot}`,
      ``,
      `## الهدف والوصف`,
      task.descriptionAr,
    ];

    if (task.technicalDetails) {
      lines.push('', `## التفاصيل التقنية`, task.technicalDetails);
    }

    if (resolvedFiles.length > 0) {
      lines.push('', `## الملفات المعنية`, ...resolvedFiles.map((f) => `- ${f}`));
    }

    if (openSubtasks.length > 0) {
      lines.push('', `## المهام الفرعية المطلوبة`, ...openSubtasks.map((s) => `- [ ] ${s.title}`));
    }

    if (task.acceptanceCriteria.length > 0) {
      lines.push('', `## معايير القبول`, ...task.acceptanceCriteria.map((c) => `- ${c}`));
    }

    if (task.nextAction) {
      lines.push('', `## الخطوة التالية المقترحة`, task.nextAction);
    }

    lines.push(
      '',
      `## قواعد BRAIN Studio الإلزامية`,
      `- حافظ على جميع مؤشرات الشارت دون حذف أي مؤشر.`,
      `- استخدم العقد الأعلى سيولة (مثل NQZ6) ولا تخلط أشهر العقود أبداً.`,
      `- افصل شموع 40-tick الخالية من الصفقات في التحليلات، وافصل الاختبارات الاصطناعية عن بيانات السوق الحقيقية.`,
      `- لا تعتبر المهمة مكتملة دون دليل تحقق واضح (نتيجة اختبار، قياس FPS/ms، أو Commit Hash).`,
    );

    return lines.join('\n');
  }

  const lines: string[] = [
    `# BRAIN Studio Task Handoff`,
    `Target Agent: ${agent ? `${agent.name} (${agent.roleEn})` : 'Unassigned'}`,
    `Task ID: ${task.id}`,
    `Title: ${task.titleEn || task.title}`,
    `Priority: ${task.priority} | Current Status: ${task.status}`,
    `Windows Workspace Root: ${normalizedRoot}`,
    ``,
    `## Summary`,
    task.descriptionAr,
  ];

  if (task.technicalDetails) {
    lines.push('', `## Technical Details`, task.technicalDetails);
  }

  if (resolvedFiles.length > 0) {
    lines.push('', `## Related Files`, ...resolvedFiles.map((f) => `- ${f}`));
  }

  if (openSubtasks.length > 0) {
    lines.push('', `## Open Subtasks`, ...openSubtasks.map((s) => `- [ ] ${s.title}`));
  }

  if (task.acceptanceCriteria.length > 0) {
    lines.push('', `## Acceptance Criteria`, ...task.acceptanceCriteria.map((c) => `- ${c}`));
  }

  if (task.nextAction) {
    lines.push('', `## Recommended Next Step`, task.nextAction);
  }

  lines.push(
    '',
    `## Mandatory BRAIN Studio Guardrails`,
    `- Do NOT remove any chart indicators when optimizing performance.`,
    `- Always isolate contracts by highest liquidity (e.g., NQZ6); never mix contract months.`,
    `- Separate empty 40-tick range bars from trade bars and keep synthetic tests separate from real market data.`,
    `- Provide concrete verification evidence (benchmark timing, test output, or Git commit hash) before marking Done.`,
  );

  return lines.join('\n');
}
