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

