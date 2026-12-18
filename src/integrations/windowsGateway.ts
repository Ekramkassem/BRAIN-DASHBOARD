import type { Agent, ProjectFile, TestRun } from '../types/project';

export interface GatewayConnectionConfig {
  baseUrl?: string;
  connected: boolean;
  lastHeartbeatAt?: string;
}

export interface LocalProjectScannerAdapter {
  readonly contractName: 'LocalProjectScannerAdapter';
  scanRoot(rootPath: string): Promise<{
    verified: boolean;
    discoveredFiles: ProjectFile[];
    error?: string;
  }>;
}

export interface GitStatusAdapter {
  readonly contractName: 'GitStatusAdapter';
  getLatestCheckpoint(rootPath: string): Promise<{
    verified: boolean;
    branch?: string;
    commitHash?: string;
    commitMessage?: string;
    dirtyFiles?: string[];
    error?: string;
  }>;
}

export interface FileMetadataReaderAdapter {
  readonly contractName: 'FileMetadataReaderAdapter';
  readMetadata(fullPath: string): Promise<{
    verified: boolean;
    exists: boolean;
    sizeBytes?: number;
    lastModified?: string;
    error?: string;
  }>;
}

export interface TestExecutionAdapter {
  readonly contractName: 'TestExecutionAdapter';
  fetchVerifiedTestRuns(rootPath: string): Promise<{
    verified: boolean;
    runs: TestRun[];
    error?: string;
  }>;
}

export interface AgentStatusAdapter {
  readonly contractName: 'AgentStatusAdapter';
  pollAgentStatuses(): Promise<{
    verified: boolean;
    agents: Pick<Agent, 'id' | 'connectionStatus' | 'lastActivity'>[];
    error?: string;
  }>;
}

export interface CloudSyncGatewayAdapter {
  readonly contractName: 'CloudSyncGatewayAdapter';
  getEndpointHealth(): Promise<{
    configured: boolean;
    reachable: boolean;
    error?: string;
  }>;
}

export interface GatewayAdapterDescriptor {
  id: string;
  name: string;
  purposeAr: string;
  purposeEn: string;
  endpointContract: string;
  status: 'not_connected';
}

export const WINDOWS_GATEWAY_CONTRACTS: GatewayAdapterDescriptor[] = [
  {
    id: 'scanner',
    name: 'LocalProjectScannerAdapter',
    purposeAr: 'فحص مجلد Brain-Studio-Recovery واكتشاف الملفات الجديدة والمرشحة فعلياً.',
    purposeEn: 'Scan Brain-Studio-Recovery folder and verify candidate files.',
    endpointContract: 'GET /gateway/v1/project/scan?root=<path>',
    status: 'not_connected',
  },
  {
    id: 'git',
    name: 'GitStatusAdapter',
    purposeAr: 'قراءة حالة Git وآخر نقطة حفظ (Commit Hash + Message) والملفات المعدلة.',
    purposeEn: 'Read Git branch, latest commit checkpoint, and dirty file list.',
    endpointContract: 'GET /gateway/v1/git/status?root=<path>',
    status: 'not_connected',
  },
  {
    id: 'files',
    name: 'FileMetadataReaderAdapter',
    purposeAr: 'قراءة بيانات الملفات المحلية وأوقات التعديل دون تعديل الكود.',
    purposeEn: 'Read file existence, size, and timestamps safely (read-only).',
    endpointContract: 'GET /gateway/v1/files/metadata?path=<fullPath>',
    status: 'not_connected',
  },
  {
    id: 'tests',
    name: 'TestExecutionAdapter',
    purposeAr: 'استقبال نتائج الاختبارات الفعلية وإيصالات البناء من بيئة ويندوز.',
    purposeEn: 'Receive verified test execution receipts and build reports.',
    endpointContract: 'GET /gateway/v1/tests/receipts',
    status: 'not_connected',
  },
  {
    id: 'agents',
    name: 'AgentStatusAdapter',
    purposeAr: 'التحقق من حالة اتصال ChatGPT و Gemini و Hydrogen Workers عبر البوابة.',
    purposeEn: 'Check live agent worker availability through the Gateway.',
    endpointContract: 'GET /gateway/v1/agents/status',
    status: 'not_connected',
  },
  {
    id: 'cloud-sync',
    name: 'CloudSyncGatewayAdapter',
    purposeAr: 'جسر المزامنة الاختياري مع Cloudflare Workers + D1.',
    purposeEn: 'Optional sync bridge to Cloudflare Workers + D1.',
    endpointContract: 'POST /gateway/v1/sync/push',
    status: 'not_connected',
  },
];

export interface GatewayHealthResult {
  reachable: boolean;
  service?: string;
  version?: string;
  projectRoot?: string;
  error?: string;
}

export interface LiveGatewayClient {
  baseUrl: string;
  checkHealth(): Promise<GatewayHealthResult>;
  readPreview(fullPath: string): Promise<{ verified: boolean; content?: string; error?: string }>;
  scanner: LocalProjectScannerAdapter;
  git: GitStatusAdapter;
  files: FileMetadataReaderAdapter;
  tests: TestExecutionAdapter;
  agents: AgentStatusAdapter;
  cloud: CloudSyncGatewayAdapter;
}

export function createDisconnectedGatewayClient(): LiveGatewayClient {
  const notConnectedMsg =
    'Windows Gateway is not connected. Browser mode cannot read local Windows filesystem or Git directly.';

  return {
    baseUrl: '',
    async checkHealth() {
      return { reachable: false, error: notConnectedMsg };
    },
    async readPreview() {
      return { verified: false, error: notConnectedMsg };
    },
    scanner: {
      contractName: 'LocalProjectScannerAdapter',
      async scanRoot() {
        return { verified: false, discoveredFiles: [], error: notConnectedMsg };
      },
    },
    git: {
      contractName: 'GitStatusAdapter',
      async getLatestCheckpoint() {
        return { verified: false, error: notConnectedMsg };
      },
    },
    files: {
      contractName: 'FileMetadataReaderAdapter',
      async readMetadata() {
        return { verified: false, exists: false, error: notConnectedMsg };
      },
    },
    tests: {
      contractName: 'TestExecutionAdapter',
      async fetchVerifiedTestRuns() {
        return { verified: false, runs: [], error: notConnectedMsg };
      },
    },
    agents: {
      contractName: 'AgentStatusAdapter',
      async pollAgentStatuses() {
        return { verified: false, agents: [], error: notConnectedMsg };
      },
    },
    cloud: {
      contractName: 'CloudSyncGatewayAdapter',
      async getEndpointHealth() {
        return { configured: false, reachable: false, error: notConnectedMsg };
      },
    },
  };
}

async function fetchGatewayJson<T>(url: string, timeoutMs = 4500): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}${text ? `: ${text.slice(0, 120)}` : ''}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export function createHttpGatewayClient(rawBaseUrl: string): LiveGatewayClient {
  const baseUrl = rawBaseUrl.trim().replace(/\/+$/, '');
  if (typeof window !== 'undefined' && ['127.0.0.1', 'localhost'].includes(window.location.hostname)
      && window.location.port === '4197' && (baseUrl === window.location.origin || baseUrl === 'http://127.0.0.1:4190' || baseUrl === 'http://127.0.0.1:4197')) {
    return createLocalDashboardClient(window.location.origin);
  }

  return {
    baseUrl,
    async checkHealth() {
      try {
        const res = await fetchGatewayJson<{
          ok?: boolean;
          service?: string;
          version?: string;
          projectRoot?: string;
        }>(`${baseUrl}/gateway/v1/health`);
        return {
          reachable: Boolean(res.ok),
          service: res.service,
          version: res.version,
          projectRoot: res.projectRoot,
        };
      } catch (err) {
        return {
          reachable: false,
          error: err instanceof Error ? err.message : 'Unable to reach Windows Gateway.',
        };
      }
    },
    async readPreview(fullPath: string) {
      try {
        return await fetchGatewayJson<{ verified: boolean; content?: string; error?: string }>(
          `${baseUrl}/gateway/v1/files/preview?path=${encodeURIComponent(fullPath)}`,
        );
      } catch (err) {
        return {
          verified: false,
          error: err instanceof Error ? err.message : 'Failed to preview file via Gateway.',
        };
      }
    },
    scanner: {
      contractName: 'LocalProjectScannerAdapter',
      async scanRoot(rootPath: string) {
        try {
          return await fetchGatewayJson<{
            verified: boolean;
            discoveredFiles: ProjectFile[];
            error?: string;
          }>(`${baseUrl}/gateway/v1/project/scan?root=${encodeURIComponent(rootPath)}`);
        } catch (err) {
          return {
            verified: false,
            discoveredFiles: [],
            error: err instanceof Error ? err.message : 'Project scan failed.',
          };
        }
      },
    },
    git: {
      contractName: 'GitStatusAdapter',
      async getLatestCheckpoint(rootPath: string) {
        try {
          return await fetchGatewayJson<{
            verified: boolean;
            branch?: string;
            commitHash?: string;
            commitMessage?: string;
            dirtyFiles?: string[];
            error?: string;
          }>(`${baseUrl}/gateway/v1/git/status?root=${encodeURIComponent(rootPath)}`);
        } catch (err) {
          return {
            verified: false,
            error: err instanceof Error ? err.message : 'Git status query failed.',
          };
        }
      },
    },
    files: {
      contractName: 'FileMetadataReaderAdapter',
      async readMetadata(fullPath: string) {
        try {
          return await fetchGatewayJson<{
            verified: boolean;
            exists: boolean;
            sizeBytes?: number;
            lastModified?: string;
            error?: string;
          }>(`${baseUrl}/gateway/v1/files/metadata?path=${encodeURIComponent(fullPath)}`);
        } catch (err) {
          return {
            verified: false,
            exists: false,
            error: err instanceof Error ? err.message : 'File metadata read failed.',
          };
        }
      },
    },
    tests: {
      contractName: 'TestExecutionAdapter',
      async fetchVerifiedTestRuns(rootPath: string) {
        try {
          return await fetchGatewayJson<{
            verified: boolean;
            runs: TestRun[];
            error?: string;
          }>(`${baseUrl}/gateway/v1/tests/receipts?root=${encodeURIComponent(rootPath)}`);
        } catch (err) {
          return {
            verified: false,
            runs: [],
            error: err instanceof Error ? err.message : 'Test receipts query failed.',
          };
        }
      },
    },
    agents: {
      contractName: 'AgentStatusAdapter',
      async pollAgentStatuses() {
        try {
          return await fetchGatewayJson<{
            verified: boolean;
            agents: Pick<Agent, 'id' | 'connectionStatus' | 'lastActivity'>[];
            error?: string;
          }>(`${baseUrl}/gateway/v1/agents/status`);
        } catch (err) {
          return {
            verified: false,
            agents: [],
            error: err instanceof Error ? err.message : 'Agent status poll failed.',
          };
        }
      },
    },
    cloud: {
      contractName: 'CloudSyncGatewayAdapter',
      async getEndpointHealth() {
        try {
          return await fetchGatewayJson<{
            configured: boolean;
            reachable: boolean;
            error?: string;
          }>(`${baseUrl}/gateway/v1/health`);
        } catch (err) {
          return {
            configured: true,
            reachable: false,
            error: err instanceof Error ? err.message : 'Gateway cloud health check failed.',
          };
        }
      },
    },
  };
}


/** Adapt the existing loopback dashboard API without exposing project files to a new server. */
export function createLocalDashboardClient(baseUrl: string): LiveGatewayClient {
  type LocalFile = { path: string; name: string; size: number; modifiedAt: string; extension: string; category: string; verified: boolean };
  const client = createDisconnectedGatewayClient();
  const get = <T,>(path: string) => fetchGatewayJson<T>(baseUrl + path, 15000);
  const message = (err: unknown) => err instanceof Error ? err.message : String(err);
  const health = () => get<{ ok: boolean; service: string; version: number; projectRoot: string }>('/api/health');
  const list = () => get<{ ok: boolean; files: LocalFile[]; truncated: boolean }>('/api/files');
  const relative = async (fullPath: string) => {
    const h = await health();
    if (!h.ok || !h.projectRoot) throw new Error('Local project root unavailable');
    const root = h.projectRoot.replace(/\\/g, '/').replace(/\/+$/, '');
    const target = fullPath.replace(/\\/g, '/');
    if (!target.toLowerCase().startsWith(root.toLowerCase() + '/')) throw new Error('File outside the BRAIN project');
    return target.slice(root.length + 1);
  };
  return {
    ...client, baseUrl,
    async checkHealth() {
      try {
        const h = await health();
        return { reachable: h.ok === true && h.service === 'brain-dashboard-local', service: h.service, version: String(h.version), projectRoot: h.projectRoot };
      } catch (err) { return { reachable: false, error: message(err) }; }
    },
    async readPreview(fullPath) {
      try {
        const path = await relative(fullPath);
        const r = await get<{ ok: boolean; content: string }>('/api/files/content?path=' + encodeURIComponent(path));
        return { verified: r.ok === true, content: r.content };
      } catch (err) { return { verified: false, error: message(err) }; }
    },
    scanner: {
      contractName: 'LocalProjectScannerAdapter',
      async scanRoot(rootPath) {
        try {
          const h = await health();
          if (!h.ok || h.projectRoot.replace(/\\/g, '/').toLowerCase() !== rootPath.replace(/\\/g, '/').toLowerCase()) throw new Error('Project root mismatch');
          const r = await list();
          if (!r.ok) throw new Error('Project scan failed');
          const discoveredFiles: ProjectFile[] = r.files.filter(f => f.verified).map(f => ({
            id: 'local-' + encodeURIComponent(f.path), name: f.name, relativePath: f.path,
            fullPath: h.projectRoot.replace(/[\\/]+$/, '') + '\\' + f.path.replace(/\//g, '\\'),
            folder: f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : 'root',
            fileType: f.extension.replace(/^\./, ''), descriptionAr: f.category,
            relatedTaskIds: [], sizeBytes: f.size, lastModified: f.modifiedAt,
            verificationState: 'verified_by_gateway', lastScanned: new Date().toISOString()
          }));
          return { verified: true, discoveredFiles };
        } catch (err) { return { verified: false, discoveredFiles: [], error: message(err) }; }
      }
    },
    git: {
      contractName: 'GitStatusAdapter',
      async getLatestCheckpoint() {
        try {
          const r = await get<{ ok: boolean; git: { available: boolean; branch?: string; head?: { hash: string; subject: string }; changedFiles: { path: string; status: string }[]; error?: string } }>('/api/git');
          const g = r.git;
          return { verified: r.ok && g.available, branch: g.branch, commitHash: g.head?.hash, commitMessage: g.head?.subject, dirtyFiles: g.changedFiles.map(f => f.status + ' ' + f.path), error: g.error };
        } catch (err) { return { verified: false, error: message(err) }; }
      }
    },
    files: {
      contractName: 'FileMetadataReaderAdapter',
      async readMetadata(fullPath) {
        try {
          const path = await relative(fullPath);
          const r = await list();
          const f = r.files.find(f => f.path.toLowerCase() === path.toLowerCase());
          // Absence from an allowlisted/capped inventory is not proof of absence on disk.
          return f ? { verified: f.verified, exists: true, sizeBytes: f.size, lastModified: f.modifiedAt } : { verified: false, exists: false, error: 'Not present in the allowlisted inventory' };
        } catch (err) { return { verified: false, exists: false, error: message(err) }; }
      }
    },
    tests: {
      contractName: 'TestExecutionAdapter',
      async fetchVerifiedTestRuns() {
        try {
          const r = await get<{ ok: boolean; verified: boolean; runs: TestRun[]; error?: string }>('/api/test-receipts');
          return { verified: r.ok === true && r.verified === true, runs: Array.isArray(r.runs) ? r.runs : [], error: r.error };
        } catch (err) {
          return { verified: false, runs: [], error: message(err) };
        }
      }
    },
    agents: {
      contractName: 'AgentStatusAdapter',
      async pollAgentStatuses() {
        try {
          const r = await get<{ ok: boolean; agents: { id: string; status: string; lastSeenUtc?: string | null }[] }>('/api/agents');
          if (!r.ok) throw new Error('Live agent status request failed');
          return {
            verified: true,
            agents: r.agents.map(agent => ({
              id: agent.id,
              connectionStatus: agent.status === 'connected' ? 'connected' : agent.status === 'offline' ? 'offline' : 'unverified',
              lastActivity: agent.lastSeenUtc || undefined
            }))
          };
        } catch (err) {
          return { verified: false, agents: [], error: message(err) };
        }
      }
    },
    cloud: {
      contractName: 'CloudSyncGatewayAdapter',
      async getEndpointHealth() {
        try {
          const r = await get<{ ok: boolean; sync: { configured: boolean; status: string } }>('/api/sync/status');
          return { configured: r.sync.configured, reachable: r.ok && r.sync.configured, error: r.sync.configured ? undefined : 'Cloud sync not configured' };
        } catch (err) { return { configured: false, reachable: false, error: message(err) }; }
      }
    }
  };
}
