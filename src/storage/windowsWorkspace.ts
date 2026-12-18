import type { ProjectData } from '../types/project';

const isLocalDashboard = () =>
  typeof window !== 'undefined' &&
  ['127.0.0.1', 'localhost'].includes(window.location.hostname) &&
  window.location.port === '4197';

export function isWindowsWorkspaceEnabled(): boolean {
  return isLocalDashboard();
}

export async function loadWindowsWorkspace(): Promise<ProjectData | null> {
  if (!isLocalDashboard()) return null;
  const response = await fetch('/api/workspace', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Workspace load failed: HTTP ${response.status}`);
  const payload = await response.json() as { ok?: boolean; data?: ProjectData | null };
  if (payload.ok !== true || payload.data == null) return null;
  if (!Array.isArray(payload.data.tasks) || !Array.isArray(payload.data.sprints) ||
      !Array.isArray(payload.data.phases)) {
    throw new Error('Workspace response has an invalid ProjectData shape');
  }
  return payload.data;
}

export async function saveWindowsWorkspace(data: ProjectData): Promise<void> {
  if (!isLocalDashboard()) return;
  const response = await fetch('/api/workspace', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ data }),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({})) as { error?: string };
    throw new Error(payload.error || `Workspace save failed: HTTP ${response.status}`);
  }
}
