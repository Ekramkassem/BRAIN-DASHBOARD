import type { ProjectData, SyncQueueItem } from '../types/project';
import { pushWorkspaceToFirestore } from '../firebase/sync';

export interface SyncResult {
  success: boolean;
  provider: 'local' | 'firestore' | 'cloudflare_d1';
  syncedAt: string;
  itemsProcessed: number;
  conflictsDetected: number;
  messageAr: string;
  messageEn: string;
}

export interface SyncAdapter {
  readonly id: 'local' | 'firestore' | 'cloudflare_d1';
  readonly displayNameAr: string;
  readonly displayNameEn: string;
  isConfigured(): boolean;
  sync(data: ProjectData, queue: SyncQueueItem[], context?: { uid?: string }): Promise<SyncResult>;
}

export class LocalOnlySyncAdapter implements SyncAdapter {
  readonly id = 'local' as const;
  readonly displayNameAr = 'التخزين المحلي (IndexedDB فقط)';
  readonly displayNameEn = 'Local Mode (IndexedDB Only)';

  isConfigured(): boolean {
    return true;
  }

  async sync(_data: ProjectData, queue: SyncQueueItem[]): Promise<SyncResult> {
    const now = new Date().toISOString();
    return {
      success: true,
      provider: 'local',
      syncedAt: now,
      itemsProcessed: queue.length,
      conflictsDetected: 0,
      messageAr: 'تم الحفظ محلياً في قاعدة بيانات المتصفح (IndexedDB). لا توجد مزامنة سحابية نشطة.',
      messageEn: 'Saved locally in browser IndexedDB. Cloud sync is not active in Local Mode.',
    };
  }
}

export class FirestoreSyncAdapter implements SyncAdapter {
  readonly id = 'firestore' as const;
  readonly displayNameAr = 'المزامنة السحابية (Firebase Firestore)';
  readonly displayNameEn = 'Cloud Sync (Firebase Firestore)';

  constructor(private readonly uid: string | null) {}

  isConfigured(): boolean {
    return Boolean(this.uid);
  }

  async sync(data: ProjectData, _queue: SyncQueueItem[]): Promise<SyncResult> {
    if (!this.uid) {
      return {
        success: false,
        provider: 'firestore',
        syncedAt: new Date().toISOString(),
        itemsProcessed: 0,
        conflictsDetected: 0,
        messageAr: 'يتطلب تسجيل الدخول بحساب Google لتفعيل المزامنة السحابية.',
        messageEn: 'Google Sign-In is required to activate Firestore cloud sync.',
      };
    }

    const count = await pushWorkspaceToFirestore(this.uid, data);
    return {
      success: true,
      provider: 'firestore',
      syncedAt: new Date().toISOString(),
      itemsProcessed: count,
      conflictsDetected: 0,
      messageAr: `تمت مزامنة ${count} سجل بنجاح مع Firebase Firestore.`,
      messageEn: `Successfully synced ${count} records to Firebase Firestore.`,
    };
  }
}

/**
 * Architectural stub for future Cloudflare Workers + D1 integration
 * via the user's Personal AI Gateway. Never fakes success or stores secrets.
 */
export class CloudflareD1SyncAdapter implements SyncAdapter {
  readonly id = 'cloudflare_d1' as const;
  readonly displayNameAr = 'Cloudflare Workers + D1 (بوابة مستقبلية)';
  readonly displayNameEn = 'Cloudflare Workers + D1 (Future Gateway)';

  constructor(private readonly endpointUrl?: string) {}

  isConfigured(): boolean {
    return Boolean(this.endpointUrl && this.endpointUrl.startsWith('https://'));
  }

  async sync(_data: ProjectData, _queue: SyncQueueItem[]): Promise<SyncResult> {
    return {
      success: false,
      provider: 'cloudflare_d1',
      syncedAt: new Date().toISOString(),
      itemsProcessed: 0,
      conflictsDetected: 0,
      messageAr:
        'محول Cloudflare Workers + D1 غير مُهيأ بعد. يلزم ضبط عنوان البوابة ورمز التحقق من جهة الخادم.',
      messageEn:
        'Cloudflare Workers + D1 adapter is not configured yet. Endpoint URL and server-side auth are required.',
    };
  }
}
