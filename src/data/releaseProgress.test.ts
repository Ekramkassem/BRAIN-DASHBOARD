import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSeedData } from './seedData';
import { applyChartInteractionProgress } from './progressUpdates';
import { applyReleaseProgress, filterReleaseTasks, RELEASE_STAGES } from './releaseProgress';
const benchmarkId = 'task-chart-webview2-performance-watch';

test('closes only the waived chart benchmark without adding test evidence', () => {
  const initial = applyChartInteractionProgress(createInitialSeedData());
  const next = applyReleaseProgress(initial);
  const benchmark = next.tasks.find(t => t.id === benchmarkId)!;
  assert.equal(benchmark.status, 'done');
  assert.equal(benchmark.verificationStatus, 'manual');
  assert.match(benchmark.completionEvidence!, /not run/i);
  assert.deepEqual(benchmark.testResults, initial.tasks.find(t => t.id === benchmarkId)!.testResults);
  assert.equal(benchmark.dueDate, undefined);
  assert.ok(benchmark.subtasks.every(t => !t.completed));
  assert.equal(next.tests, initial.tests);
  assert.equal(next.tasks.find(t => t.id === 'task-cache-verify')?.status, initial.tasks.find(t => t.id === 'task-cache-verify')?.status);
});

test('backfills missing release work once, retains user edits and excludes deleted tasks', () => {
  const next = applyReleaseProgress(createInitialSeedData());
  assert.equal(RELEASE_STAGES.length, 7);
  assert.ok(RELEASE_STAGES.every(s => s.taskIds.every(id => next.tasks.some(t => t.id === id))));
  const custom = { ...next, tasks: next.tasks.map(t => t.id === 'task-release-r01' ? { ...t, title: 'My custom title', isDeleted: true } : t) };
  assert.strictEqual(applyReleaseProgress(custom), custom);
  assert.equal(filterReleaseTasks(custom, 'all').some(t => t.id === 'task-release-r01'), false);
  assert.ok(!filterReleaseTasks(next, 'open').some(t => t.id === benchmarkId));
  assert.ok(filterReleaseTasks(next, 'closed').some(t => t.id === benchmarkId));
  const q = next.syncQueue.map(t => t.id);
  assert.equal(q.length, new Set(q).size);
});

test('does not overwrite a newer chart benchmark decision or close sprints with other open tasks', () => {
  const initial = applyChartInteractionProgress(createInitialSeedData());
  const base = initial.tasks.find(t => t.id === benchmarkId)!;
  const existing = { ...initial, tasks: initial.tasks.map(t => t.id === benchmarkId ? { ...t, updatedAt: '2026-12-20T09:00:00Z', title: 'Owner follow-up' } : t).concat({ ...base, id: 'other-user-task' }) };
  const next = applyReleaseProgress(existing);
  assert.equal(next.tasks.find(t => t.id === benchmarkId)?.title, 'Owner follow-up');
  assert.equal(next.sprints.find(s => s.id === base.sprintId)?.status, 'planned');
});

test('fills the dated checkpoint without overwriting a verified workspace checkpoint', () => {
  const seed = createInitialSeedData();
  assert.equal(applyReleaseProgress(seed).syncMeta.lastGitCheckpoint?.commitHash, '202001e');
  const checkpoint = { label: 'Owner checkpoint', commitHash: '1234567', recordedAt: '2026-12-19T15:12:00+02:00', verificationStatus: 'verified' as const };
  const existing = { ...seed, syncMeta: { ...seed.syncMeta, lastGitCheckpoint: checkpoint } };
  assert.strictEqual(applyReleaseProgress(existing).syncMeta.lastGitCheckpoint, checkpoint);
});
