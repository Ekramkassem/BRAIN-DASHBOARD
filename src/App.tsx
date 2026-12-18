import { useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import type {
  ActivityEvent,
  Decision,
  HistoricalSnapshot,
  Language,
  NavSection,
  PhaseStatus,
  ProjectData,
  ProjectFile,
  ProjectNote,
  RoadmapPhase,
  Sprint,
  Task,
  TaskStatus,
  TestRun,
} from './types/project';
import { createInitialSeedData } from './data/seedData';
import {
  clearProjectDataIDB,
  getSavedAutoSyncEnabled,
  getSavedGatewayUrl,
  getSavedLanguage,
  getSavedSidebarCollapsed,
  loadProjectDataFromIDB,
  saveAutoSyncEnabled,
  saveGatewayUrl,
  saveLanguagePreference,
  saveProjectDataToIDB,
  saveSidebarCollapsed,
} from './storage/idb';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './firebase/config';
import {
  ensureUserProfile,
  pullWorkspaceFromFirestore,
  pushWorkspaceToFirestore,
} from './firebase/sync';
import { createHttpGatewayClient } from './integrations/windowsGateway';
import { isWindowsWorkspaceEnabled, loadWindowsWorkspace, saveWindowsWorkspace } from './storage/windowsWorkspace';
import {
  mergeScannedFilesIntoRegistry,
  scanViaDirectoryPicker,
  scanViaFileList,
  type ParsedGitCheckpoint,
  type ScannedFileEntry,
} from './utils/localScanner';
import { t } from './i18n/translations';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer, type ToastMessage } from './components/ToastContainer';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { TaskModal } from './components/TaskModal';
import { SharedBoardModal } from './components/SharedBoardModal';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { HandoffPromptModal } from './components/HandoffPromptModal';
import { EditSnapshotModal } from './components/EditSnapshotModal';
import { OverviewPage } from './components/OverviewPage';
import { SprintBoardPage } from './components/SprintBoardPage';
import { TasksPage } from './components/TasksPage';
import { RoadmapPage } from './components/RoadmapPage';
import { FilesPage } from './components/FilesPage';
import { AgentsPage } from './components/AgentsPage';
import { TestsPage } from './components/TestsPage';
import { DecisionsPage } from './components/DecisionsPage';
import { ActivityPage } from './components/ActivityPage';
import { DataSyncPage } from './components/DataSyncPage';
import { SettingsPage } from './components/SettingsPage';

function DashboardApp() {
  const [lang, setLang] = useState<Language>(getSavedLanguage);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(getSavedSidebarCollapsed);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [data, setData] = useState<ProjectData>(() => createInitialSeedData());
  const [loadingStorage, setLoadingStorage] = useState(true);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [syncing, setSyncing] = useState(false);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(getSavedAutoSyncEnabled);
  const [gatewayUrl, setGatewayUrl] = useState<string>(getSavedGatewayUrl);
  const [scanningLocal, setScanningLocal] = useState(false);
  const [testingGateway, setTestingGateway] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultModalStatus, setDefaultModalStatus] = useState<TaskStatus>('todo');

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [handoffContext, setHandoffContext] = useState<{ taskId?: string; agentId?: string }>({});
  const [snapshotModalOpen, setSnapshotModalOpen] = useState(false);

  const [sharedBoardModalOpen, setSharedBoardModalOpen] = useState(false);
  const [sharedBoardId] = useState<string | null>(() => {
    try {
      return new URLSearchParams(window.location.search).get('share');
    } catch {
      return null;
    }
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const autoSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const addToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  // Apply RTL/LTR and language attribute to <html>
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    saveLanguagePreference(lang);
  }, [lang]);

  // Global Ctrl+K / Cmd+K shortcut for Quick Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Open shared board modal automatically when ?share=<boardId> is in URL
  useEffect(() => {
    if (sharedBoardId) {
      setSharedBoardModalOpen(true);
    }
  }, [sharedBoardId]);

  // Online/offline listeners
  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Boot: Windows workspace is authoritative in the local WebView2 host;
  // IndexedDB remains the browser fallback and an offline recovery mirror.
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      let saved: ProjectData | null = null;
      if (isWindowsWorkspaceEnabled()) {
        try {
          saved = await loadWindowsWorkspace();
        } catch (err) {
          console.warn('Windows workspace unavailable; falling back to IndexedDB:', err);
        }
      }
      if (!saved) saved = await loadProjectDataFromIDB();
      if (!mounted) return;
      if (saved) {
        setData(saved);
        if (isWindowsWorkspaceEnabled()) void saveProjectDataToIDB(saved);
      } else {
        const seed = createInitialSeedData();
        setData(seed);
        void saveProjectDataToIDB(seed);
      }
      setLoadingStorage(false);
    };
    void load();

    void testConnection();

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (!mounted) return;
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        try {
          await ensureUserProfile(nextUser, getSavedLanguage());
          setData((prev) => {
            const updated: ProjectData = {
              ...prev,
              syncMeta: { ...prev.syncMeta, mode: 'cloud_firestore' },
            };
            void saveProjectDataToIDB(updated);
            return updated;
          });
        } catch (err) {
          console.error(err);
        }
      }
    });

    return () => {
      mounted = false;
      unsubAuth();
    };
  }, []);

  const persistMutation = useCallback(
    (updater: (prev: ProjectData) => ProjectData, activity?: Omit<ActivityEvent, 'id' | 'timestamp'>) => {
      setData((prev) => {
        const nextBase = updater(prev);
        const now = new Date().toISOString();
        const activities = activity
          ? [
              {
                ...activity,
                id: `act-${Date.now().toString(36)}`,
                timestamp: now,
              },
              ...nextBase.activities,
            ]
          : nextBase.activities;

        const next: ProjectData = {
          ...nextBase,
          activities,
        };
        void saveProjectDataToIDB(next);
        return next;
      });
    },
    [],
  );


  // Persist the complete ProjectData snapshot to the local Windows workspace.
  // Mutations still mirror to IndexedDB immediately; this debounced write makes
  // the Windows service the durable source of truth when running in WebView2.
  useEffect(() => {
    if (loadingStorage || sharedBoardId || !isWindowsWorkspaceEnabled()) return;
    const timer = window.setTimeout(() => {
      void saveWindowsWorkspace(data).catch((err) => {
        console.error('Windows workspace save failed:', err);
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [data, loadingStorage, sharedBoardId]);

  // Local-only background inventory refresh. Never claim test/agent execution from a scan.
  useEffect(() => {
    if (loadingStorage || sharedBoardId || window.location.port !== '4197' ||
        !['127.0.0.1', 'localhost'].includes(window.location.hostname)) return;
    let stopped = false;
    let busy = false;
    const refresh = async () => {
      if (busy || stopped || document.visibilityState === 'hidden') return;
      busy = true;
      try {
        const client = createHttpGatewayClient(window.location.origin);
        const health = await client.checkHealth();
        if (stopped) return;
        if (!health.reachable || !health.projectRoot) {
          persistMutation(prev => prev.syncMeta.gatewayConnected ? {...prev, syncMeta: {...prev.syncMeta, gatewayConnected: false}} : prev);
          return;
        }
        const [scan, git, liveAgents, testReceipts] = await Promise.all([
          client.scanner.scanRoot(health.projectRoot),
          client.git.getLatestCheckpoint(health.projectRoot),
          client.agents.pollAgentStatuses(),
          client.tests.fetchVerifiedTestRuns(health.projectRoot)
        ]);
        if (stopped || (!scan.verified && !liveAgents.verified && !testReceipts.verified)) return;
        const now = new Date().toISOString();
        persistMutation(prev => {
          const mergedFiles = scan.verified
            ? mergeScannedFilesIntoRegistry(prev.files, scan.discoveredFiles.map(f => ({
                relativePath: f.relativePath, name: f.name, sizeBytes: f.sizeBytes ?? 0,
                lastModified: f.lastModified ?? now
              })), health.projectRoot!, now, 'windows_gateway').files
            : prev.files;
          const updatedAgents = liveAgents.verified
            ? prev.agents.map(agent => {
                const live = liveAgents.agents.find(item => item.id === agent.id);
                return live ? { ...agent, connectionStatus: live.connectionStatus, lastActivity: live.lastActivity } : agent;
              })
            : prev.agents;
          const updatedTests = testReceipts.verified
            ? [...prev.tests.filter(existing => !testReceipts.runs.some(run => run.id === existing.id)), ...testReceipts.runs]
            : prev.tests;
          return {
            ...prev,
            projectRoot: scan.verified ? health.projectRoot! : prev.projectRoot,
            files: mergedFiles,
            agents: updatedAgents,
            tests: updatedTests,
            syncMeta: scan.verified ? {...prev.syncMeta, gatewayConnected: true, gatewayUrl: window.location.origin,
              scanSource: 'windows_gateway', lastLocalScanAt: now,
              lastGitCheckpoint: git.verified && git.commitHash ? {
                label: git.commitMessage || git.branch || 'HEAD', commitHash: git.commitHash,
                recordedAt: now, verificationStatus: 'verified'
              } : prev.syncMeta.lastGitCheckpoint} : prev.syncMeta
          };
        });
      } finally { busy = false; }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60000);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [loadingStorage, sharedBoardId, persistMutation]);

  // Automatic debounced Firestore sync when signed in, online, autoSyncEnabled, and syncQueue has pending items
  useEffect(() => {
    if (!user || !online || !autoSyncEnabled || data.syncQueue.length === 0 || syncing) {
      return;
    }

    if (autoSyncTimerRef.current) {
      clearTimeout(autoSyncTimerRef.current);
    }

    autoSyncTimerRef.current = setTimeout(async () => {
      setSyncing(true);
      try {
        await pushWorkspaceToFirestore(user.uid, data);
        const now = new Date().toISOString();
        setData((prev) => {
          const next: ProjectData = {
            ...prev,
            syncQueue: [],
            syncMeta: {
              ...prev.syncMeta,
              mode: 'cloud_firestore',
              lastSyncAt: now,
            },
          };
          void saveProjectDataToIDB(next);
          return next;
        });
      } catch (err) {
        console.error('Auto-sync failed:', err);
      } finally {
        setSyncing(false);
      }
    }, 1800);

    return () => {
      if (autoSyncTimerRef.current) {
        clearTimeout(autoSyncTimerRef.current);
      }
    };
  }, [user, online, autoSyncEnabled, data, syncing]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      addToast('success', t(lang, 'تم تسجيل الدخول بنجاح!', 'Signed in with Google!'));
    } catch (err) {
      addToast(
        'error',
        err instanceof Error ? err.message : t(lang, 'فشل تسجيل الدخول', 'Google Sign-In failed'),
      );
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setData((prev) => {
        const next: ProjectData = {
          ...prev,
          syncMeta: { ...prev.syncMeta, mode: 'local' },
        };
        void saveProjectDataToIDB(next);
        return next;
      });
      addToast('info', t(lang, 'تم تسجيل الخروج والعودة إلى الوضع المحلي.', 'Signed out; switched to Local Mode.'));
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Sign-out failed');
    }
  };

  const handlePushCloudSync = async () => {
    if (!user) {
      await handleSignIn();
      return;
    }
    setSyncing(true);
    try {
      const count = await pushWorkspaceToFirestore(user.uid, data);
      const now = new Date().toISOString();
      persistMutation(
        (prev) => ({
          ...prev,
          syncQueue: [],
          syncMeta: {
            ...prev.syncMeta,
            mode: 'cloud_firestore',
            lastSyncAt: now,
          },
        }),
        {
          eventType: 'sync_event',
          titleAr: `تمت مزامنة ${count} سجل مع Firebase Firestore`,
          titleEn: `Synced ${count} records to Firebase Firestore`,
          source: 'Firestore Cloud Sync',
          verificationState: 'verified',
        },
      );
      addToast('success', t(lang, `تمت مزامنة ${count} سجل بنجاح.`, `Synced ${count} records to Firestore.`));
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : t(lang, 'فشلت المزامنة', 'Sync failed'));
    } finally {
      setSyncing(false);
    }
  };

  const handlePullCloudSync = async () => {
    if (!user) return;
    setSyncing(true);
    try {
      const pulled = await pullWorkspaceFromFirestore(user.uid, data);
      setData(pulled);
      await saveProjectDataToIDB(pulled);
      addToast('success', t(lang, 'تم جلب أحدث البيانات من Firestore.', 'Pulled latest workspace from Firestore.'));
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : t(lang, 'تعذر الجلب', 'Pull failed'));
    } finally {
      setSyncing(false);
    }
  };

  const applyLocalScanResults = (
    entries: ScannedFileEntry[],
    gitCheckpoint: ParsedGitCheckpoint,
    scanSource: 'browser_picker' | 'windows_gateway',
    folderLabel: string,
  ) => {
    const now = new Date().toISOString();
    const merged = mergeScannedFilesIntoRegistry(
      data.files,
      entries,
      data.projectRoot,
      now,
      scanSource,
    );

    persistMutation(
      (prev) => ({
        ...prev,
        files: merged.files,
        syncMeta: {
          ...prev.syncMeta,
          lastLocalScanAt: now,
          scanSource,
          gatewayConnected: scanSource === 'windows_gateway' ? true : prev.syncMeta.gatewayConnected,
          lastGitCheckpoint:
            gitCheckpoint.branch || gitCheckpoint.commitHash
              ? {
                  label:
                    gitCheckpoint.commitMessage ||
                    `${gitCheckpoint.branch ?? 'HEAD'} (${gitCheckpoint.commitHash ?? 'local'})`,
                  commitHash: gitCheckpoint.commitHash,
                  recordedAt: now,
                  verificationStatus: 'verified',
                }
              : prev.syncMeta.lastGitCheckpoint,
        },
        syncQueue: [
          ...prev.syncQueue,
          {
            id: `sq-scan-${Date.now()}`,
            entityType: 'file',
            entityId: folderLabel,
            operation: 'upsert',
            queuedAt: now,
            retries: 0,
          },
        ],
      }),
      {
        eventType: 'file_discovered',
        titleAr: `فحص مجلد ${folderLabel}: تم التحقق من ${merged.verifiedCount} ملف واكتشاف ${merged.addedCount} ملف جديد`,
        titleEn: `Scanned ${folderLabel}: verified ${merged.verifiedCount} files, discovered ${merged.addedCount} new files`,
        source: scanSource === 'windows_gateway' ? 'Windows Gateway' : 'Browser Folder Scan',
        verificationState: 'verified',
      },
    );

    addToast(
      'success',
      t(
        lang,
        `تم الفحص: ${merged.verifiedCount} ملف متحقق (${merged.addedCount} مضاف جديد).`,
        `Scan complete: ${merged.verifiedCount} verified (${merged.addedCount} newly added).`,
      ),
    );
  };

  const handleScanBrowserFolder = async () => {
    setScanningLocal(true);
    try {
      const res = await scanViaDirectoryPicker();
      applyLocalScanResults(res.entries, res.gitCheckpoint, 'browser_picker', res.folderName);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // User cancelled picker silently
      } else {
        addToast(
          'error',
          err instanceof Error
            ? err.message
            : t(lang, 'تعذر فتح منتقي المجلد في المتصفح — جرب زر الاختيار البديل.', 'Folder picker blocked — try the Fallback selector.'),
        );
      }
    } finally {
      setScanningLocal(false);
    }
  };

  const handleScanFallbackFiles = async (fileList: FileList) => {
    setScanningLocal(true);
    try {
      const res = await scanViaFileList(fileList);
      applyLocalScanResults(res.entries, res.gitCheckpoint, 'browser_picker', res.folderName);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Folder scan failed');
    } finally {
      setScanningLocal(false);
    }
  };

  const handleTestGateway = async () => {
    setTestingGateway(true);
    try {
      const client = createHttpGatewayClient(gatewayUrl);
      const health = await client.checkHealth();
      if (health.reachable) {
        persistMutation((prev) => ({
          ...prev,
          syncMeta: {
            ...prev.syncMeta,
            gatewayConnected: true,
            gatewayUrl,
          },
        }));
        addToast(
          'success',
          t(lang, `بوابة ويندوز متصلة بنجاح (${health.service ?? 'OK'}).`, `Windows Gateway connected (${health.service ?? 'OK'}).`),
        );
      } else {
        persistMutation((prev) => ({
          ...prev,
          syncMeta: { ...prev.syncMeta, gatewayConnected: false },
        }));
        addToast(
          'error',
          health.error ||
            t(lang, 'تعذر الوصول إلى بوابة ويندوز المحلية.', 'Windows Gateway is unreachable.'),
        );
      }
    } finally {
      setTestingGateway(false);
    }
  };

  const handleScanWindowsGateway = async () => {
    setScanningLocal(true);
    setTestingGateway(true);
    try {
      const client = createHttpGatewayClient(gatewayUrl);
      const health = await client.checkHealth();
      if (!health.reachable) {
        persistMutation((prev) => ({
          ...prev,
          syncMeta: { ...prev.syncMeta, gatewayConnected: false },
        }));
        addToast(
          'error',
          t(
            lang,
            `بوابة ويندوز غير متصلة على ${gatewayUrl}. شغّل scripts/brain-windows-gateway.mjs أولاً أو استخدم فحص المجلد من المتصفح.`,
            `Windows Gateway unreachable at ${gatewayUrl}. Run scripts/brain-windows-gateway.mjs or use Browser Folder Scan.`,
          ),
        );
        return;
      }

      const targetRoot = health.projectRoot || data.projectRoot;
      const [scanRes, gitRes] = await Promise.all([
        client.scanner.scanRoot(targetRoot),
        client.git.getLatestCheckpoint(targetRoot),
      ]);

      if (!scanRes.verified) {
        addToast('error', scanRes.error || t(lang, 'فشل فحص البوابة.', 'Gateway scan failed.'));
        return;
      }

      const entries: ScannedFileEntry[] = scanRes.discoveredFiles.map((f) => ({
        relativePath: f.relativePath,
        name: f.name,
        sizeBytes: f.sizeBytes ?? 0,
        lastModified: f.lastModified ?? new Date().toISOString(),
        previewSnippet: f.previewSnippet,
      }));

      applyLocalScanResults(
        entries,
        {
          branch: gitRes.branch,
          commitHash: gitRes.commitHash,
          commitMessage: gitRes.commitMessage,
        },
        'windows_gateway',
        'Windows Gateway',
      );
    } finally {
      setScanningLocal(false);
      setTestingGateway(false);
    }
  };

  const handleFetchFilePreview = async (file: ProjectFile): Promise<string | undefined> => {
    const client = createHttpGatewayClient(gatewayUrl);
    const res = await client.readPreview(file.fullPath);
    if (res.verified && res.content !== undefined) {
      persistMutation((prev) => ({
        ...prev,
        files: prev.files.map((item) =>
          item.id === file.id ? { ...item, previewSnippet: res.content } : item,
        ),
      }));
      return res.content;
    }
    addToast('error', res.error || t(lang, 'تعذر قراءة معاينة الملف.', 'Failed to read file preview.'));
    return undefined;
  };

  const handleSaveTask = (task: Task, isNew: boolean) => {
    persistMutation(
      (prev) => ({
        ...prev,
        tasks: isNew
          ? [task, ...prev.tasks]
          : prev.tasks.map((item) => (item.id === task.id ? task : item)),
        syncQueue: [
          ...prev.syncQueue,
          {
            id: `sq-${Date.now()}`,
            entityType: 'task',
            entityId: task.id,
            operation: 'upsert',
            queuedAt: new Date().toISOString(),
            retries: 0,
          },
        ],
      }),
      {
        eventType: isNew ? 'task_created' : 'task_updated',
        titleAr: isNew ? `إنشاء مهمة: ${task.title}` : `تحديث مهمة: ${task.title}`,
        titleEn: isNew ? `Created task: ${task.titleEn || task.title}` : `Updated task: ${task.titleEn || task.title}`,
        source: 'Dashboard UI',
        agentId: task.assignedAgentId,
        verificationState: task.verificationStatus,
      },
    );
    addToast(
      'success',
      isNew ? t(lang, 'تمت إضافة المهمة بنجاح.', 'Task created.') : t(lang, 'تم حفظ تعديلات المهمة.', 'Task updated.'),
    );
  };

  const handleSoftDeleteTask = (taskId: string) => {
    const target = data.tasks.find((tk) => tk.id === taskId);
    persistMutation(
      (prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          tk.id === taskId ? { ...tk, isDeleted: true, updatedAt: new Date().toISOString() } : tk,
        ),
        syncQueue: [
          ...prev.syncQueue,
          {
            id: `sq-${Date.now()}`,
            entityType: 'task',
            entityId: taskId,
            operation: 'upsert',
            queuedAt: new Date().toISOString(),
            retries: 0,
          },
        ],
      }),
      {
        eventType: 'task_updated',
        titleAr: `أرشفة (حذف مؤقت) لمهمة: ${target?.title ?? taskId}`,
        titleEn: `Soft-deleted task: ${target?.titleEn || target?.title || taskId}`,
        source: 'Dashboard UI',
        verificationState: 'manual',
      },
    );
    addToast('info', t(lang, 'تم الحذف المؤقت للمهمة.', 'Task soft-deleted.'));
  };

  const handleRestoreTask = (taskId: string) => {
    const target = data.tasks.find((tk) => tk.id === taskId);
    persistMutation(
      (prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          tk.id === taskId ? { ...tk, isDeleted: false, updatedAt: new Date().toISOString() } : tk,
        ),
        syncQueue: [
          ...prev.syncQueue,
          {
            id: `sq-${Date.now()}`,
            entityType: 'task',
            entityId: taskId,
            operation: 'upsert',
            queuedAt: new Date().toISOString(),
            retries: 0,
          },
        ],
      }),
      {
        eventType: 'task_updated',
        titleAr: `استعادة مهمة من الأرشيف: ${target?.title ?? taskId}`,
        titleEn: `Restored archived task: ${target?.titleEn || target?.title || taskId}`,
        source: 'Tasks Archive',
        verificationState: 'manual',
      },
    );
    addToast('success', t(lang, 'تمت استعادة المهمة بنجاح.', 'Task restored.'));
  };

  const handlePermanentDeleteTask = (taskId: string) => {
    const target = data.tasks.find((tk) => tk.id === taskId);
    persistMutation(
      (prev) => ({
        ...prev,
        tasks: prev.tasks.filter((tk) => tk.id !== taskId),
      }),
      {
        eventType: 'task_updated',
        titleAr: `حذف نهائي لمهمة: ${target?.title ?? taskId}`,
        titleEn: `Permanently deleted task: ${target?.titleEn || target?.title || taskId}`,
        source: 'Tasks Archive',
        verificationState: 'manual',
      },
    );
    addToast('info', t(lang, 'تم حذف المهمة نهائياً.', 'Task permanently removed.'));
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    persistMutation((prev) => ({
      ...prev,
      tasks: prev.tasks.map((tk) =>
        tk.id === taskId
          ? {
              ...tk,
              updatedAt: new Date().toISOString(),
              subtasks: tk.subtasks.map((st) =>
                st.id === subtaskId ? { ...st, completed: !st.completed } : st,
              ),
            }
          : tk,
      ),
      syncQueue: [
        ...prev.syncQueue,
        {
          id: `sq-${Date.now()}`,
          entityType: 'task',
          entityId: taskId,
          operation: 'upsert',
          queuedAt: new Date().toISOString(),
          retries: 0,
        },
      ],
    }));
  };

  const handleMoveTaskStatus = (taskId: string, newStatus: TaskStatus) => {
    const target = data.tasks.find((tk) => tk.id === taskId);
    if (!target || target.status === newStatus) return;

    persistMutation(
      (prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          tk.id === taskId ? { ...tk, status: newStatus, updatedAt: new Date().toISOString() } : tk,
        ),
        syncQueue: [
          ...prev.syncQueue,
          {
            id: `sq-${Date.now()}`,
            entityType: 'task',
            entityId: taskId,
            operation: 'upsert',
            queuedAt: new Date().toISOString(),
            retries: 0,
          },
        ],
      }),
      {
        eventType: 'status_changed',
        titleAr: `تغيير حالة "${target.title}" إلى ${newStatus}`,
        titleEn: `Moved "${target.titleEn || target.title}" to ${newStatus}`,
        source: 'Sprint Board',
        agentId: target.assignedAgentId,
        verificationState: 'manual',
      },
    );
  };

  const handleCreateSprint = (sprint: Sprint) => {
    persistMutation(
      (prev) => ({
        ...prev,
        sprints: [sprint, ...prev.sprints],
      }),
      {
        eventType: 'sprint_created',
        titleAr: `إنشاء سبرنت جديد: ${sprint.name}`,
        titleEn: `Created sprint: ${sprint.name}`,
        source: 'Sprint Board',
        verificationState: 'manual',
      },
    );
    addToast('success', t(lang, 'تم إنشاء السبرنت الجديد.', 'Sprint created.'));
  };

  const handleToggleMilestone = (phaseId: string, milestoneId: string) => {
    persistMutation((prev) => ({
      ...prev,
      phases: prev.phases.map((p) =>
        p.id === phaseId
          ? {
              ...p,
              updatedAt: new Date().toISOString(),
              milestones: p.milestones.map((m) =>
                m.id === milestoneId ? { ...m, completed: !m.completed } : m,
              ),
            }
          : p,
      ),
    }));
  };

  const handleAddMilestone = (phaseId: string, titleAr: string) => {
    persistMutation((prev) => ({
      ...prev,
      phases: prev.phases.map((p) =>
        p.id === phaseId
          ? {
              ...p,
              updatedAt: new Date().toISOString(),
              milestones: [
                ...p.milestones,
                {
                  id: `ms-${Date.now().toString(36)}`,
                  titleAr,
                  completed: false,
                  verificationStatus: 'manual',
                },
              ],
            }
          : p,
      ),
    }));
    addToast('success', t(lang, 'تمت إضافة نقطة الإنجاز.', 'Milestone added.'));
  };

  const handleAddPhase = (phase: RoadmapPhase) => {
    persistMutation((prev) => ({
      ...prev,
      phases: [...prev.phases, phase],
    }));
    addToast('success', t(lang, 'تمت إضافة المرحلة الجديدة.', 'Phase added.'));
  };

  const handleUpdatePhaseStatus = (phaseId: string, status: PhaseStatus) => {
    persistMutation((prev) => ({
      ...prev,
      phases: prev.phases.map((p) =>
        p.id === phaseId ? { ...p, status, updatedAt: new Date().toISOString() } : p,
      ),
    }));
  };

  const handleAddFile = (file: ProjectFile) => {
    persistMutation(
      (prev) => ({
        ...prev,
        files: [file, ...prev.files],
      }),
      {
        eventType: 'file_discovered',
        titleAr: `إضافة مرجع ملف: ${file.relativePath}`,
        titleEn: `Added file reference: ${file.relativePath}`,
        source: 'Files Map',
        verificationState: 'manual',
      },
    );
    addToast('success', t(lang, 'تمت إضافة مرجع الملف.', 'File reference added.'));
  };

  const handleAssignAgentTask = (agentId: string, taskId: string, outcomeNote: string) => {
    const taskObj = data.tasks.find((tk) => tk.id === taskId);
    const agentObj = data.agents.find((ag) => ag.id === agentId);
    if (!taskObj || !agentObj) return;
    const now = new Date().toISOString();

    persistMutation(
      (prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          tk.id === taskId ? { ...tk, assignedAgentId: agentId, updatedAt: now } : tk,
        ),
        agents: prev.agents.map((ag) =>
          ag.id === agentId
            ? {
                ...ag,
                currentTaskId: taskId,
                lastActivity: now,
                lastResponse: outcomeNote || ag.lastResponse,
                history: outcomeNote
                  ? [
                      {
                        id: `ah-${Date.now().toString(36)}`,
                        taskId,
                        taskTitle: taskObj.title,
                        outcomeAr: outcomeNote,
                        timestamp: now,
                        verificationStatus: 'manual',
                      },
                      ...ag.history,
                    ]
                  : ag.history,
              }
            : ag,
        ),
      }),
      {
        eventType: outcomeNote ? 'agent_report' : 'agent_assigned',
        titleAr: outcomeNote
          ? `تقرير يدوي لـ ${agentObj.name}: ${taskObj.title}`
          : `تعيين "${taskObj.title}" إلى ${agentObj.name}`,
        titleEn: outcomeNote
          ? `Manual agent report for ${agentObj.name}: ${taskObj.titleEn || taskObj.title}`
          : `Assigned "${taskObj.titleEn || taskObj.title}" to ${agentObj.name}`,
        source: 'Agents Panel',
        agentId,
        verificationState: 'manual',
      },
    );
    addToast('success', t(lang, 'تم تحديث تعيين الوكيل وسجله.', 'Agent assignment updated.'));
  };

  const handleAddTestRun = (testRun: TestRun) => {
    persistMutation(
      (prev) => ({
        ...prev,
        tests: [testRun, ...prev.tests],
      }),
      {
        eventType: 'test_executed',
        titleAr: `تسجيل اختبار: ${testRun.name} (${testRun.status})`,
        titleEn: `Logged test run: ${testRun.name} (${testRun.status})`,
        source: 'Testing Center',
        agentId: testRun.agentId,
        verificationState: 'manual',
      },
    );
    addToast('success', t(lang, 'تم حفظ نتيجة الاختبار.', 'Test result recorded.'));
  };

  const handleUpdateTestRun = (testId: string, updates: Partial<TestRun>) => {
    const target = data.tests.find((tr) => tr.id === testId);
    persistMutation(
      (prev) => ({
        ...prev,
        tests: prev.tests.map((tr) => (tr.id === testId ? { ...tr, ...updates } : tr)),
        syncQueue: [
          ...prev.syncQueue,
          {
            id: `sq-test-${Date.now()}`,
            entityType: 'test',
            entityId: testId,
            operation: 'upsert',
            queuedAt: new Date().toISOString(),
            retries: 0,
          },
        ],
      }),
      {
        eventType: 'test_executed',
        titleAr: `تحديث حالة الاختبار "${target?.name ?? testId}" إلى ${updates.status ?? target?.status ?? ''}`,
        titleEn: `Updated test "${target?.name ?? testId}" status to ${updates.status ?? target?.status ?? ''}`,
        source: 'Testing Center',
        verificationState: 'manual',
      },
    );
    addToast('success', t(lang, 'تم تحديث حالة الاختبار.', 'Test run updated.'));
  };

  const handleAddDecision = (decision: Decision) => {
    persistMutation(
      (prev) => ({
        ...prev,
        decisions: [decision, ...prev.decisions],
      }),
      {
        eventType: 'decision_recorded',
        titleAr: `تسجيل قرار: ${decision.title}`,
        titleEn: `Recorded decision: ${decision.title}`,
        source: 'Decisions Log',
        verificationState: 'manual',
      },
    );
    addToast('success', t(lang, 'تم تسجيل القرار الهندسي.', 'Decision recorded.'));
  };

  const handleAddNote = (note: ProjectNote) => {
    persistMutation((prev) => ({
      ...prev,
      notes: [note, ...prev.notes],
    }));
    addToast('success', t(lang, 'تم حفظ الملاحظة.', 'Note saved.'));
  };

  const handleSaveSnapshot = (updated: HistoricalSnapshot) => {
    persistMutation(
      (prev) => ({
        ...prev,
        historicalSnapshot: updated,
      }),
      {
        eventType: 'sync_event',
        titleAr: `تحديث لقطة بيانات ${updated.contract} (${updated.importedSessions}/${updated.totalSessions} جلسة)`,
        titleEn: `Updated ${updated.contract} snapshot (${updated.importedSessions}/${updated.totalSessions} sessions)`,
        source: 'Data Snapshot Editor',
        verificationState: 'manual',
      },
    );
    addToast('success', t(lang, 'تم تحديث لقطة البيانات التاريخية.', 'Historical snapshot updated.'));
  };

  const handleRestoreBackup = async (restored: ProjectData) => {
    setData(restored);
    await saveProjectDataToIDB(restored);
    addToast('success', t(lang, 'تمت استعادة النسخة الاحتياطية بنجاح.', 'Backup restored successfully.'));
  };

  const handleResetSeed = async () => {
    await clearProjectDataIDB();
    const fresh = createInitialSeedData();
    setData(fresh);
    await saveProjectDataToIDB(fresh);
    addToast('info', t(lang, 'تمت إعادة ضبط البيانات إلى الحالة التأسيسية.', 'Workspace reset to initial seed data.'));
  };

  const handleToggleAutoSync = (enabled: boolean) => {
    setAutoSyncEnabled(enabled);
    saveAutoSyncEnabled(enabled);
    addToast(
      'info',
      enabled
        ? t(lang, 'تم تفعيل المزامنة السحابية التلقائية.', 'Auto-sync to Firestore enabled.')
        : t(lang, 'تم إيقاف المزامنة التلقائية (يدوي فقط).', 'Auto-sync paused (manual Push/Pull only).'),
    );
  };

  const handleSaveGatewayUrl = (url: string) => {
    const clean = url.trim() || 'http://127.0.0.1:4190';
    setGatewayUrl(clean);
    saveGatewayUrl(clean);
    addToast('info', t(lang, 'تم حفظ عنوان بوابة ويندوز.', 'Windows Gateway URL saved.'));
  };

  const blockedCount = data.tasks.filter((tk) => !tk.isDeleted && tk.status === 'blocked').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F4F5FC] via-[#F5F6FC] to-[#ECEEFB] text-slate-900 flex">
      <Sidebar
        lang={lang}
        activeSection={activeSection}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onSelectSection={setActiveSection}
        onToggleCollapse={() => {
          setSidebarCollapsed((prev) => {
            const next = !prev;
            saveSidebarCollapsed(next);
            return next;
          });
        }}
        onCloseMobile={() => setMobileMenuOpen(false)}
        blockedCount={blockedCount}
        pendingSyncCount={data.syncQueue.length}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopHeader
          lang={lang}
          user={user}
          authLoading={authLoading}
          syncing={syncing}
          syncMeta={data.syncMeta}
          tasks={data.tasks}
          files={data.files}
          decisions={data.decisions}
          onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickAddTask={() => {
            setEditingTask(null);
            setDefaultModalStatus('todo');
            setTaskModalOpen(true);
          }}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onSelectSearchResult={(section, itemId) => {
            setActiveSection(section);
            if (section === 'tasks' && itemId) {
              const found = data.tasks.find((tk) => tk.id === itemId);
              if (found) {
                setEditingTask(found);
                setTaskModalOpen(true);
              }
            }
          }}
          onOpenSyncPage={() => setActiveSection('data-sync')}
        />

        <main className="flex-1 p-3.5 lg:p-5 max-w-[1580px] w-full mx-auto">
          {loadingStorage ? (
            <div className="flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
              <span>{t(lang, 'جاري تحميل بيانات BRAIN Studio...', 'Loading BRAIN Studio workspace...')}</span>
            </div>
          ) : (
            <>
              {activeSection === 'overview' && (
                <OverviewPage
                  lang={lang}
                  data={data}
                  onNavigate={setActiveSection}
                  onEditTask={(tk) => {
                    setEditingTask(tk);
                    setTaskModalOpen(true);
                  }}
                  onCreateTask={(st) => {
                    setEditingTask(null);
                    setDefaultModalStatus(st ?? 'todo');
                    setTaskModalOpen(true);
                  }}
                  onMoveTaskStatus={handleMoveTaskStatus}
                  onOpenShareBoard={() => setSharedBoardModalOpen(true)}
                  onEditSnapshot={() => setSnapshotModalOpen(true)}
                />
              )}

              {activeSection === 'sprint-board' && (
                <SprintBoardPage
                  lang={lang}
                  data={data}
                  onEditTask={(tk) => {
                    setEditingTask(tk);
                    setTaskModalOpen(true);
                  }}
                  onCreateTask={(st) => {
                    setEditingTask(null);
                    setDefaultModalStatus(st ?? 'todo');
                    setTaskModalOpen(true);
                  }}
                  onMoveTaskStatus={handleMoveTaskStatus}
                  onCreateSprint={handleCreateSprint}
                  onOpenShareBoard={() => setSharedBoardModalOpen(true)}
                />
              )}

              {activeSection === 'tasks' && (
                <TasksPage
                  lang={lang}
                  data={data}
                  onEditTask={(tk) => {
                    setEditingTask(tk);
                    setTaskModalOpen(true);
                  }}
                  onCreateTask={() => {
                    setEditingTask(null);
                    setDefaultModalStatus('todo');
                    setTaskModalOpen(true);
                  }}
                  onMoveTaskStatus={handleMoveTaskStatus}
                  onToggleSubtask={handleToggleSubtask}
                  onRestoreTask={handleRestoreTask}
                  onPermanentDeleteTask={handlePermanentDeleteTask}
                  onOpenHandoff={(tk) => {
                    setHandoffContext({ taskId: tk.id, agentId: tk.assignedAgentId });
                    setHandoffOpen(true);
                  }}
                />
              )}

              {activeSection === 'roadmap' && (
                <RoadmapPage
                  lang={lang}
                  data={data}
                  onToggleMilestone={handleToggleMilestone}
                  onAddMilestone={handleAddMilestone}
                  onAddPhase={handleAddPhase}
                  onUpdatePhaseStatus={handleUpdatePhaseStatus}
                />
              )}

              {activeSection === 'files' && (
                <FilesPage
                  lang={lang}
                  data={data}
                  scanningLocal={scanningLocal}
                  onAddFile={handleAddFile}
                  onScanBrowserFolder={handleScanBrowserFolder}
                  onScanFallbackFiles={handleScanFallbackFiles}
                  onScanWindowsGateway={handleScanWindowsGateway}
                  onFetchFilePreview={handleFetchFilePreview}
                  onToast={addToast}
                />
              )}

              {activeSection === 'agents' && (
                <AgentsPage
                  lang={lang}
                  data={data}
                  onAssignTask={handleAssignAgentTask}
                  onOpenHandoff={(agentId, taskId) => {
                    setHandoffContext({ agentId, taskId });
                    setHandoffOpen(true);
                  }}
                />
              )}

              {activeSection === 'tests' && (
                <TestsPage
                  lang={lang}
                  data={data}
                  onAddTestRun={handleAddTestRun}
                  onUpdateTestRun={handleUpdateTestRun}
                />
              )}

              {activeSection === 'decisions' && (
                <DecisionsPage
                  lang={lang}
                  data={data}
                  onAddDecision={handleAddDecision}
                  onAddNote={handleAddNote}
                />
              )}

              {activeSection === 'activity' && <ActivityPage lang={lang} data={data} />}

              {activeSection === 'data-sync' && (
                <DataSyncPage
                  lang={lang}
                  data={data}
                  user={user}
                  online={online}
                  syncing={syncing}
                  autoSyncEnabled={autoSyncEnabled}
                  onToggleAutoSync={handleToggleAutoSync}
                  onSignIn={handleSignIn}
                  onPushCloudSync={handlePushCloudSync}
                  onPullCloudSync={handlePullCloudSync}
                  onRestoreBackup={handleRestoreBackup}
                  onResetSeed={handleResetSeed}
                  onEditSnapshot={() => setSnapshotModalOpen(true)}
                  onTestGateway={handleTestGateway}
                  onToast={addToast}
                />
              )}

              {activeSection === 'settings' && (
                <SettingsPage
                  lang={lang}
                  data={data}
                  gatewayUrl={gatewayUrl}
                  autoSyncEnabled={autoSyncEnabled}
                  testingGateway={testingGateway}
                  onSetLang={setLang}
                  onSaveGatewayUrl={handleSaveGatewayUrl}
                  onToggleAutoSync={handleToggleAutoSync}
                  onTestGatewayConnection={handleTestGateway}
                  onScanGatewayNow={handleScanWindowsGateway}
                />
              )}
            </>
          )}
        </main>
      </div>

      <TaskModal
        open={taskModalOpen}
        lang={lang}
        task={editingTask}
        defaultStatus={defaultModalStatus}
        sprints={data.sprints}
        agents={data.agents}
        files={data.files}
        allTasks={data.tasks}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
        onSoftDelete={handleSoftDeleteTask}
        onOpenHandoff={(tk) => {
          setHandoffContext({ taskId: tk.id, agentId: tk.assignedAgentId });
          setHandoffOpen(true);
        }}
      />

      <CommandPaletteModal
        open={commandPaletteOpen}
        lang={lang}
        tasks={data.tasks}
        files={data.files}
        decisions={data.decisions}
        onClose={() => setCommandPaletteOpen(false)}
        onNavigate={setActiveSection}
        onSelectTask={(tk) => {
          setEditingTask(tk);
          setTaskModalOpen(true);
        }}
        onQuickAddTask={() => {
          setEditingTask(null);
          setDefaultModalStatus('todo');
          setTaskModalOpen(true);
        }}
        onOpenHandoff={() => {
          setHandoffContext({});
          setHandoffOpen(true);
        }}
        onTriggerFolderScan={() => {
          setActiveSection('files');
        }}
        onPushSync={() => {
          void handlePushCloudSync();
        }}
        onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
      />

      <HandoffPromptModal
        open={handoffOpen}
        lang={lang}
        initialTaskId={handoffContext.taskId}
        initialAgentId={handoffContext.agentId}
        tasks={data.tasks}
        agents={data.agents}
        files={data.files}
        projectRoot={data.projectRoot}
        onClose={() => setHandoffOpen(false)}
        onCopiedPrompt={(task, agent) => {
          addToast(
            'success',
            t(
              lang,
              `تم نسخ أمر التسليم للمهمة "${task.title}"${agent ? ` (${agent.name})` : ''}.`,
              `Copied handoff prompt for "${task.titleEn || task.title}"${agent ? ` (${agent.name})` : ''}.`,
            ),
          );
        }}
      />

      <EditSnapshotModal
        open={snapshotModalOpen}
        lang={lang}
        snapshot={data.historicalSnapshot}
        onClose={() => setSnapshotModalOpen(false)}
        onSave={handleSaveSnapshot}
      />

      <SharedBoardModal
        open={sharedBoardModalOpen}
        initialBoardId={sharedBoardId}
        lang={lang}
        user={user}
        tasks={data.tasks}
        onSignIn={handleSignIn}
        onClose={() => setSharedBoardModalOpen(false)}
        onToast={addToast}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DashboardApp />
    </ErrorBoundary>
  );
}
