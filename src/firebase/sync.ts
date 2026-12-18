import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './config';
import type {
  ActivityEvent,
  Agent,
  Decision,
  Language,
  ProjectData,
  ProjectFile,
  RoadmapPhase,
  SharedBoardDoc,
  SharedBoardTask,
  Sprint,
  Task,
  TestRun,
} from '../types/project';
import { clampStr, sanitizeId } from '../utils/calculations';

export async function ensureUserProfile(user: User, language: Language): Promise<void> {
  const uid = sanitizeId(user.uid);
  const profilePath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  try {
    const profileRef = doc(db, 'users', uid);
    const existingSnap = await getDoc(profileRef);
    const displayName = clampStr(user.displayName || 'BRAIN Studio User', 120);
    const photoURL = clampStr(user.photoURL || '', 512);

    if (!existingSnap.exists()) {
      await setDoc(profileRef, {
        uid,
        displayName,
        ...(photoURL ? { photoURL } : {}),
        language,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(profileRef, {
        displayName,
        ...(photoURL ? { photoURL } : {}),
        language,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  if (user.email) {
    try {
      const privateRef = doc(db, 'users', uid, 'private', 'info');
      const existingPriv = await getDoc(privateRef);
      const email = clampStr(user.email, 254);
      if (!existingPriv.exists()) {
        await setDoc(privateRef, {
          uid,
          email,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(privateRef, {
          email,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }
}

function buildTaskDocPayload(task: Task, uid: string, isCreate: boolean) {
  const id = sanitizeId(task.id);
  return {
    id,
    ownerId: uid,
    title: clampStr(task.title, 200) || 'Untitled Task',
    ...(task.titleEn ? { titleEn: clampStr(task.titleEn, 200) } : {}),
    descriptionAr: clampStr(task.descriptionAr, 2000),
    ...(task.technicalDetails ? { technicalDetails: clampStr(task.technicalDetails, 4000) } : {}),
    status: task.status,
    priority: task.priority,
    sprintId: sanitizeId(task.sprintId),
    ...(task.assignedAgentId ? { assignedAgentId: clampStr(task.assignedAgentId, 128) } : {}),
    ...(task.dueDate ? { dueDate: clampStr(task.dueDate, 64) } : {}),
    ...(task.nextAction ? { nextAction: clampStr(task.nextAction, 500) } : {}),
    ...(task.completionEvidence ? { completionEvidence: clampStr(task.completionEvidence, 1000) } : {}),
    ...(task.sourceOfInfo ? { sourceOfInfo: clampStr(task.sourceOfInfo, 300) } : {}),
    verificationStatus: task.verificationStatus,
    ...(typeof task.estimatedHours === 'number' ? { estimatedHours: task.estimatedHours } : {}),
    ...(typeof task.actualHours === 'number' ? { actualHours: task.actualHours } : {}),
    isDeleted: Boolean(task.isDeleted),
    relatedFiles: task.relatedFiles.slice(0, 20).map((f) => clampStr(f, 200)),
    dependencies: task.dependencies.slice(0, 20).map((d) => clampStr(d, 128)),
    labels: task.labels.slice(0, 15).map((l) => clampStr(l, 48)),
    acceptanceCriteria: task.acceptanceCriteria.slice(0, 20).map((a) => clampStr(a, 240)),
    subtasks: task.subtasks.slice(0, 30),
    comments: task.comments.slice(0, 50),
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

export async function pushWorkspaceToFirestore(uidRaw: string, data: ProjectData): Promise<number> {
  const uid = sanitizeId(uidRaw);
  let syncedCount = 0;

  // Check existing docs first so we preserve immutable createdAt on updates
  const syncCollection = async <T extends { id: string }>(
    colName: string,
    items: T[],
    mapper: (item: T, exists: boolean) => Record<string, unknown>,
  ) => {
    const colPath = `users/${uid}/${colName}`;
    try {
      const existingSnap = await getDocs(
        query(collection(db, colPath), where('ownerId', '==', uid), limit(100)),
      );
      const existingIds = new Set(existingSnap.docs.map((d) => d.id));

      const batch = writeBatch(db);
      let ops = 0;
      for (const item of items.slice(0, 100)) {
        const docId = sanitizeId(item.id);
        const ref = doc(db, colPath, docId);
        const exists = existingIds.has(docId);
        const payload = mapper(item, exists);
        if (exists) {
          batch.update(ref, payload);
        } else {
          batch.set(ref, payload);
        }
        ops++;
        syncedCount++;
      }
      if (ops > 0) {
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, colPath);
    }
  };

  await syncCollection('sprints', data.sprints, (sprint: Sprint, exists) => ({
    ...(exists ? {} : { id: sanitizeId(sprint.id), ownerId: uid, createdAt: serverTimestamp() }),
    name: clampStr(sprint.name, 120),
    goalAr: clampStr(sprint.goalAr, 1000),
    ...(sprint.goalEn ? { goalEn: clampStr(sprint.goalEn, 1000) } : {}),
    status: sprint.status,
    startDate: clampStr(sprint.startDate, 64),
    endDate: clampStr(sprint.endDate, 64),
    updatedAt: serverTimestamp(),
  }));

  await syncCollection('tasks', data.tasks, (task: Task, exists) => {
    const full = buildTaskDocPayload(task, uid, !exists);
    if (!exists) return full;
    const { id: _id, ownerId: _o, ...mutable } = full;
    return mutable;
  });

  await syncCollection('phases', data.phases, (phase: RoadmapPhase, exists) => ({
    ...(exists ? {} : { id: sanitizeId(phase.id), ownerId: uid, createdAt: serverTimestamp() }),
    code: clampStr(phase.code, 32),
    titleAr: clampStr(phase.titleAr, 200),
    ...(phase.titleEn ? { titleEn: clampStr(phase.titleEn, 200) } : {}),
    descriptionAr: clampStr(phase.descriptionAr, 2000),
    status: phase.status,
    order: phase.order,
    milestones: phase.milestones.slice(0, 30),
    updatedAt: serverTimestamp(),
  }));

  await syncCollection('files', data.files, (file: ProjectFile, exists) => ({
    ...(exists ? {} : { id: sanitizeId(file.id), ownerId: uid, createdAt: serverTimestamp() }),
    name: clampStr(file.name, 200),
    relativePath: clampStr(file.relativePath, 400),
    fullPath: clampStr(file.fullPath, 600),
    folder: clampStr(file.folder, 300),
    fileType: clampStr(file.fileType, 32),
    descriptionAr: clampStr(file.descriptionAr, 1000),
    verificationState: file.verificationState,
    ...(file.gitStatus ? { gitStatus: clampStr(file.gitStatus, 64) } : {}),
    ...(file.lastModified ? { lastModified: clampStr(file.lastModified, 64) } : {}),
    ...(file.lastScanned ? { lastScanned: clampStr(file.lastScanned, 64) } : {}),
    relatedTaskIds: file.relatedTaskIds.slice(0, 20),
    updatedAt: serverTimestamp(),
  }));

  await syncCollection('agents', data.agents, (agent: Agent, exists) => ({
    ...(exists ? {} : { id: sanitizeId(agent.id), ownerId: uid, createdAt: serverTimestamp() }),
    name: clampStr(agent.name, 120),
    roleAr: clampStr(agent.roleAr, 200),
    roleEn: clampStr(agent.roleEn, 200),
    provider: clampStr(agent.provider, 120),
    connectionStatus: agent.connectionStatus,
    ...(agent.currentTaskId ? { currentTaskId: clampStr(agent.currentTaskId, 128) } : {}),
    ...(agent.assignedSprintId ? { assignedSprintId: clampStr(agent.assignedSprintId, 128) } : {}),
    ...(agent.lastActivity ? { lastActivity: clampStr(agent.lastActivity, 64) } : {}),
    ...(agent.lastResponse ? { lastResponse: clampStr(agent.lastResponse, 2000) } : {}),
    reviewStatus: clampStr(agent.reviewStatus, 64),
    history: agent.history.slice(0, 50),
    updatedAt: serverTimestamp(),
  }));

  await syncCollection('tests', data.tests, (tr: TestRun, exists) => ({
    ...(exists ? {} : { id: sanitizeId(tr.id), ownerId: uid, createdAt: serverTimestamp() }),
    name: clampStr(tr.name, 200),
    component: clampStr(tr.component, 120),
    category: tr.category,
    status: tr.status,
    isHistorical: tr.isHistorical,
    ...(tr.lastExecution ? { lastExecution: clampStr(tr.lastExecution, 64) } : {}),
    ...(typeof tr.durationMs === 'number' ? { durationMs: tr.durationMs } : {}),
    passedCount: tr.passedCount,
    failedCount: tr.failedCount,
    ...(tr.evidencePath ? { evidencePath: clampStr(tr.evidencePath, 400) } : {}),
    ...(tr.gitCommit ? { gitCommit: clampStr(tr.gitCommit, 64) } : {}),
    ...(tr.agentId ? { agentId: clampStr(tr.agentId, 128) } : {}),
    ...(tr.notes ? { notes: clampStr(tr.notes, 2000) } : {}),
    updatedAt: serverTimestamp(),
  }));

  await syncCollection('decisions', data.decisions, (dec: Decision, exists) => ({
    ...(exists ? {} : { id: sanitizeId(dec.id), ownerId: uid, createdAt: serverTimestamp() }),
    title: clampStr(dec.title, 200),
    date: clampStr(dec.date, 64),
    context: clampStr(dec.context, 2000),
    finalDecision: clampStr(dec.finalDecision, 2000),
    reason: clampStr(dec.reason, 2000),
    impact: clampStr(dec.impact, 1500),
    status: dec.status,
    relatedTaskIds: dec.relatedTaskIds.slice(0, 20),
    relatedFiles: dec.relatedFiles.slice(0, 20),
    updatedAt: serverTimestamp(),
  }));

  // Activities are immutable append-only in rules
  const actColPath = `users/${uid}/activities`;
  try {
    const existingActs = await getDocs(
      query(collection(db, actColPath), where('ownerId', '==', uid), limit(100)),
    );
    const existingActIds = new Set(existingActs.docs.map((d) => d.id));
    const actBatch = writeBatch(db);
    let actOps = 0;
    for (const act of data.activities.slice(0, 50)) {
      const actId = sanitizeId(act.id);
      if (!existingActIds.has(actId)) {
        actBatch.set(doc(db, actColPath, actId), {
          id: actId,
          ownerId: uid,
          eventType: clampStr(act.eventType, 48),
          titleAr: clampStr(act.titleAr, 300),
          ...(act.titleEn ? { titleEn: clampStr(act.titleEn, 300) } : {}),
          source: clampStr(act.source, 120),
          ...(act.agentId ? { agentId: clampStr(act.agentId, 128) } : {}),
          timestamp: clampStr(act.timestamp, 64),
          verificationState: clampStr(act.verificationState, 32),
          createdAt: serverTimestamp(),
        });
        actOps++;
        syncedCount++;
      }
    }
    if (actOps > 0) {
      await actBatch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, actColPath);
  }

  return syncedCount;
}

export async function pullWorkspaceFromFirestore(
  uidRaw: string,
  currentData: ProjectData,
): Promise<ProjectData> {
  const uid = sanitizeId(uidRaw);

  const fetchCol = async <T>(colName: string): Promise<T[]> => {
    const colPath = `users/${uid}/${colName}`;
    try {
      const snap = await getDocs(
        query(collection(db, colPath), where('ownerId', '==', uid), limit(100)),
      );
      return snap.docs.map((d) => d.data() as T);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  };

  const [tasks, sprints, phases, files, agents, tests, decisions, activities] = await Promise.all([
    fetchCol<Task>('tasks'),
    fetchCol<Sprint>('sprints'),
    fetchCol<RoadmapPhase>('phases'),
    fetchCol<ProjectFile>('files'),
    fetchCol<Agent>('agents'),
    fetchCol<TestRun>('tests'),
    fetchCol<Decision>('decisions'),
    fetchCol<ActivityEvent>('activities'),
  ]);

  if (tasks.length === 0 && sprints.length === 0 && phases.length === 0) {
    return currentData;
  }

  const normalizeDate = (val: unknown, fallback: string): string => {
    if (typeof val === 'string') return val;
    if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
      return (val as { toDate: () => Date }).toDate().toISOString();
    }
    return fallback;
  };

  const nowIso = new Date().toISOString();

  return {
    ...currentData,
    tasks: tasks.length > 0
      ? tasks.map((t) => ({
          ...t,
          createdAt: normalizeDate(t.createdAt, nowIso),
          updatedAt: normalizeDate(t.updatedAt, nowIso),
          relatedFiles: t.relatedFiles ?? [],
          dependencies: t.dependencies ?? [],
          acceptanceCriteria: t.acceptanceCriteria ?? [],
          testResults: t.testResults ?? [],
          comments: t.comments ?? [],
          labels: t.labels ?? [],
          subtasks: t.subtasks ?? [],
        }))
      : currentData.tasks,
    sprints: sprints.length > 0
      ? sprints.map((s) => ({
          ...s,
          createdAt: normalizeDate(s.createdAt, nowIso),
          updatedAt: normalizeDate(s.updatedAt, nowIso),
        }))
      : currentData.sprints,
    phases: phases.length > 0
      ? phases
          .map((p) => ({
            ...p,
            updatedAt: normalizeDate(p.updatedAt, nowIso),
          }))
          .sort((a, b) => a.order - b.order)
      : currentData.phases,
    files: files.length > 0 ? files : currentData.files,
    agents: agents.length > 0 ? agents : currentData.agents,
    tests: tests.length > 0 ? tests : currentData.tests,
    decisions: decisions.length > 0 ? decisions : currentData.decisions,
    activities: activities.length > 0
      ? activities.sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      : currentData.activities,
    syncQueue: [],
    syncMeta: {
      ...currentData.syncMeta,
      mode: 'cloud_firestore',
      lastSyncAt: nowIso,
    },
  };
}

export async function createSharedBoardFromTasks(
  uidRaw: string,
  title: string,
  tasks: Task[],
): Promise<string> {
  const uid = sanitizeId(uidRaw);
  const boardId = sanitizeId(`brain-${uid.slice(0, 8)}-${Date.now().toString(36)}`);
  const boardPath = `sharedBoards/${boardId}`;

  try {
    await setDoc(doc(db, 'sharedBoards', boardId), {
      id: boardId,
      ownerId: uid,
      title: clampStr(title, 200) || 'BRAIN Studio Shared Board',
      shareEnabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    const active = tasks.filter((t) => !t.isDeleted).slice(0, 15);
    for (const task of active) {
      const mappedStatus: SharedBoardTask['status'] =
        task.status === 'done'
          ? 'done'
          : task.status === 'in_progress' || task.status === 'review'
            ? 'in_progress'
            : 'todo';
      const taskId = sanitizeId(task.id);
      batch.set(doc(db, 'sharedBoards', boardId, 'tasks', taskId), {
        id: taskId,
        boardId,
        ownerId: uid,
        title: clampStr(task.title, 200),
        status: mappedStatus,
        priority: task.priority,
        assignee: clampStr(task.assignedAgentId || 'Unassigned', 120),
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return boardId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, boardPath);
  }
}

export async function loadSharedBoardMeta(boardIdRaw: string): Promise<SharedBoardDoc | null> {
  const boardId = sanitizeId(boardIdRaw);
  const path = `sharedBoards/${boardId}`;
  try {
    const snap = await getDoc(doc(db, 'sharedBoards', boardId));
    if (!snap.exists()) return null;
    return snap.data() as SharedBoardDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeSharedBoardTasks(
  boardIdRaw: string,
  onTasks: (tasks: SharedBoardTask[]) => void,
): Unsubscribe {
  const boardId = sanitizeId(boardIdRaw);
  const path = `sharedBoards/${boardId}/tasks`;
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onTasks(snap.docs.map((d) => d.data() as SharedBoardTask));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function updateSharedBoardTaskStatus(
  boardIdRaw: string,
  taskIdRaw: string,
  status: SharedBoardTask['status'],
  updatedByUid: string,
): Promise<void> {
  const boardId = sanitizeId(boardIdRaw);
  const taskId = sanitizeId(taskIdRaw);
  const path = `sharedBoards/${boardId}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'sharedBoards', boardId, 'tasks', taskId), {
      status,
      updatedBy: clampStr(updatedByUid, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
