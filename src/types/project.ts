export type Language = 'ar' | 'en';

export type NavSection =
  | 'overview'
  | 'sprint-board'
  | 'tasks'
  | 'roadmap'
  | 'files'
  | 'agents'
  | 'tests'
  | 'decisions'
  | 'activity'
  | 'data-sync'
  | 'settings';

export type TaskStatus =
  | 'backlog'
  | 'todo'
  | 'in_progress'
  | 'review'
  | 'done'
  | 'blocked';

export type TaskPriority = 'critical' | 'high' | 'medium' | 'low';

export type VerificationStatus =
  | 'verified'
  | 'historical'
  | 'needs_verification'
  | 'manual'
  | 'discovered';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface TaskTestRef {
  name: string;
  status: 'passed' | 'failed' | 'not_run' | 'needs_review';
  isHistorical: boolean;
}

export interface Task {
  id: string;
  title: string;
  titleEn?: string;
  descriptionAr: string;
  technicalDetails?: string;
  status: TaskStatus;
  priority: TaskPriority;
  sprintId: string;
  assignedAgentId?: string;
  createdAt: string;
  updatedAt: string;
  dueDate?: string;
  relatedFiles: string[];
  dependencies: string[];
  acceptanceCriteria: string[];
  testResults: TaskTestRef[];
  comments: TaskComment[];
  completionEvidence?: string;
  sourceOfInfo: string;
  verificationStatus: VerificationStatus;
  nextAction?: string;
  labels: string[];
  subtasks: Subtask[];
  estimatedHours?: number;
  actualHours?: number;
  isDeleted: boolean;
}

export type SprintStatus = 'planned' | 'active' | 'completed';

export interface Sprint {
  id: string;
  name: string;
  goalAr: string;
  goalEn?: string;
  status: SprintStatus;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoadmapMilestone {
  id: string;
  titleAr: string;
  titleEn?: string;
  completed: boolean;
  verificationStatus: VerificationStatus;
  noteAr?: string;
}

export type PhaseStatus = 'completed' | 'in_progress' | 'next' | 'planned';

export interface RoadmapPhase {
  id: string;
  code: string;
  titleAr: string;
  titleEn?: string;
  descriptionAr: string;
  descriptionEn?: string;
  status: PhaseStatus;
  order: number;
  milestones: RoadmapMilestone[];
  updatedAt: string;
}

export type FileVerificationState =
  | 'seeded_reference'
  | 'candidate_unverified'
  | 'verified_by_gateway'
  | 'missing';

export interface ProjectFile {
  id: string;
  name: string;
  relativePath: string;
  fullPath: string;
  folder: string;
  fileType: string;
  descriptionAr: string;
  descriptionEn?: string;
  relatedTaskIds: string[];
  lastModified?: string;
  lastScanned?: string;
  sizeBytes?: number;
  previewSnippet?: string;
  verificationState: FileVerificationState;
  gitStatus?: string;
}

export type AgentConnectionStatus = 'unverified' | 'connected' | 'offline';

export interface AgentHistoryEntry {
  id: string;
  taskId?: string;
  taskTitle: string;
  outcomeAr: string;
  timestamp: string;
  verificationStatus: VerificationStatus;
}

export interface Agent {
  id: string;
  name: string;
  roleAr: string;
  roleEn: string;
  provider: string;
  connectionStatus: AgentConnectionStatus;
  currentTaskId?: string;
  assignedSprintId?: string;
  lastActivity?: string;
  lastResponse?: string;
  reviewStatus: 'pending_review' | 'approved' | 'needs_revision' | 'unverified';
  history: AgentHistoryEntry[];
}

export type TestCategory = 'regression' | 'build' | 'performance' | 'indicator' | 'backtest';
export type TestStatus = 'passed' | 'failed' | 'running' | 'not_run' | 'needs_review';

export interface TestRun {
  id: string;
  name: string;
  component: string;
  category: TestCategory;
  lastExecution?: string;
  status: TestStatus;
  durationMs?: number;
  passedCount: number;
  failedCount: number;
  evidencePath?: string;
  gitCommit?: string;
  agentId?: string;
  isHistorical: boolean;
  notes?: string;
}

export type DecisionStatus = 'active' | 'historical' | 'needs_review' | 'superseded';

export interface Decision {
  id: string;
  title: string;
  date: string;
  context: string;
  finalDecision: string;
  reason: string;
  impact: string;
  relatedTaskIds: string[];
  relatedFiles: string[];
  status: DecisionStatus;
}

export interface ProjectNote {
  id: string;
  title: string;
  content: string;
  attachedFiles: string[];
  updatedAt: string;
  verificationStatus: VerificationStatus;
}

export type ActivityEventType =
  | 'task_created'
  | 'task_updated'
  | 'status_changed'
  | 'sprint_created'
  | 'sprint_completed'
  | 'file_discovered'
  | 'git_checkpoint'
  | 'test_executed'
  | 'agent_assigned'
  | 'agent_report'
  | 'decision_recorded'
  | 'sync_event';

export interface ActivityEvent {
  id: string;
  eventType: ActivityEventType;
  titleAr: string;
  titleEn: string;
  source: string;
  agentId?: string;
  timestamp: string;
  verificationState: VerificationStatus;
}

export interface SyncQueueItem {
  id: string;
  entityType: 'task' | 'sprint' | 'phase' | 'file' | 'agent' | 'test' | 'decision' | 'note' | 'activity';
  entityId: string;
  operation: 'upsert' | 'delete';
  queuedAt: string;
  retries: number;
  lastError?: string;
}

export interface SyncMetadata {
  mode: 'local' | 'cloud_firestore' | 'cloudflare_unconfigured';
  lastSyncAt?: string;
  autoSyncEnabled?: boolean;
  gatewayUrl?: string;
  lastLocalScanAt?: string;
  scanSource?: 'browser_picker' | 'windows_gateway';
  lastGitCheckpoint?: {
    label: string;
    commitHash?: string;
    recordedAt: string;
    verificationStatus: VerificationStatus;
  };
  cloudflareEndpointConfigured: boolean;
  gatewayConnected: boolean;
}

export interface HistoricalSnapshot {
  asOfDate: string;
  importedSessions: number;
  totalSessions: number;
  candles: number;
  trades: number;
  compressedSizeMb: number;
  recordedPeriod: string;
  contract: string;
  noteAr: string;
  noteEn: string;
}

export interface ProjectData {
  schemaVersion: number;
  projectRoot: string;
  tasks: Task[];
  sprints: Sprint[];
  phases: RoadmapPhase[];
  files: ProjectFile[];
  agents: Agent[];
  tests: TestRun[];
  decisions: Decision[];
  notes: ProjectNote[];
  activities: ActivityEvent[];
  syncQueue: SyncQueueItem[];
  syncMeta: SyncMetadata;
  historicalSnapshot: HistoricalSnapshot;
}

export interface SharedBoardTask {
  id: string;
  boardId: string;
  ownerId: string;
  title: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: TaskPriority;
  assignee?: string;
  updatedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SharedBoardDoc {
  id: string;
  ownerId: string;
  title: string;
  shareEnabled: boolean;
}
