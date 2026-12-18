import type { Language, ProjectData } from '../types/project';

const DB_NAME = 'brain_studio_control_center';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const WORKSPACE_KEY = 'primary_project_data';

const PREF_KEYS = {
  language: 'bs_pref_language',
  sidebarCollapsed: 'bs_pref_sidebar_collapsed',
  boardView: 'bs_pref_board_view',
  gatewayUrl: 'bs_pref_gateway_url',
  autoSyncEnabled: 'bs_pref_auto_sync',
} as const;

export const DEFAULT_GATEWAY_URL = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname) && window.location.port === '4197' ? window.location.origin : 'http://127.0.0.1:4190';

export function getSavedGatewayUrl(): string {
  try {
    const val = localStorage.getItem(PREF_KEYS.gatewayUrl);
    return val && val.trim().length > 0 ? val.trim() : DEFAULT_GATEWAY_URL;
  } catch {
    return DEFAULT_GATEWAY_URL;
  }
}

export function saveGatewayUrl(url: string): void {
  try {
    localStorage.setItem(PREF_KEYS.gatewayUrl, url.trim() || DEFAULT_GATEWAY_URL);
  } catch {
    // Ignore
  }
}

export function getSavedAutoSyncEnabled(): boolean {
  try {
    const val = localStorage.getItem(PREF_KEYS.autoSyncEnabled);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function saveAutoSyncEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(PREF_KEYS.autoSyncEnabled, String(enabled));
  } catch {
    // Ignore
  }
}

export function getSavedLanguage(): Language {
  try {
    const val = localStorage.getItem(PREF_KEYS.language);
    return val === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export function saveLanguagePreference(lang: Language): void {
  try {
    localStorage.setItem(PREF_KEYS.language, lang);
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export function getSavedSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(PREF_KEYS.sidebarCollapsed) === 'true';
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(PREF_KEYS.sidebarCollapsed, String(collapsed));
  } catch {
    // Ignore
  }
}

export function getSavedBoardView(): 'kanban' | 'table' {
  try {
    return localStorage.getItem(PREF_KEYS.boardView) === 'table' ? 'table' : 'kanban';
  } catch {
    return 'kanban';
  }
}

export function saveBoardView(mode: 'kanban' | 'table'): void {
  try {
    localStorage.setItem(PREF_KEYS.boardView, mode);
  } catch {
    // Ignore
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

export async function loadProjectDataFromIDB(): Promise<ProjectData | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(WORKSPACE_KEY);
      req.onsuccess = () => {
        resolve((req.result as ProjectData | undefined) ?? null);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read from IndexedDB.'));
    });
  } catch {
    // Fallback to localStorage snapshot if IndexedDB is blocked
    try {
      const fallback = localStorage.getItem('bs_fallback_workspace');
      return fallback ? (JSON.parse(fallback) as ProjectData) : null;
    } catch {
      return null;
    }
  }
}

export async function saveProjectDataToIDB(data: ProjectData): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, WORKSPACE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Failed to write to IndexedDB.'));
    });
  } catch {
    try {
      localStorage.setItem('bs_fallback_workspace', JSON.stringify(data));
    } catch {
      // Ignore fallback quota failures
    }
  }
}

export async function clearProjectDataIDB(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(WORKSPACE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Failed to clear IndexedDB.'));
    });
  } catch {
    try {
      localStorage.removeItem('bs_fallback_workspace');
    } catch {
      // Ignore
    }
  }
}

export function exportProjectJson(data: ProjectData): string {
  return JSON.stringify(
    {
      ...data,
      exportedAt: new Date().toISOString(),
      application: 'BRAIN Studio Control Center',
    },
    null,
    2,
  );
}
