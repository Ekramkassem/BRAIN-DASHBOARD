import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createLocalDashboardClient } from '../src/integrations/windowsGateway.ts';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dashboard = path.dirname(frontend);
const dist = path.join(frontend, 'dist');
const ui = path.join(dashboard, 'ui');
const require = createRequire(import.meta.url);
const { createDashboardServer } = require(path.join(dashboard, 'server.cjs'));
const index = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
assert.match(index, /assets\//, 'Built Vite assets must exist');
const server = createDashboardServer({uiRoot: dist});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
try {
  const base = 'http://127.0.0.1:' + server.address().port;
  const client = createLocalDashboardClient(base);
  const health = await client.checkHealth();
  assert.equal(health.reachable, true);
  assert.ok(health.projectRoot);
  const scan = await client.scanner.scanRoot(health.projectRoot);
  assert.equal(scan.verified, true);
  assert.ok(scan.discoveredFiles.length > 0, 'No project inventory');
  const git = await client.git.getLatestCheckpoint(health.projectRoot);
  const html = await (await fetch(base + '/')).text();
  assert.equal(html, index);
  const outside = await client.readPreview(path.join(dashboard, '..', '..', 'outside.txt'));
  assert.equal(outside.verified, false);
  console.log(JSON.stringify({health: 'passed', files: scan.discoveredFiles.length, gitVerified: git.verified, staticHtml: 'passed', outsideRootRejected: true}));
} finally { await new Promise(resolve => server.close(resolve)); }
await fs.mkdir(ui, {recursive: true});
await fs.cp(dist, ui, {recursive: true, force: true});
assert.equal(await fs.readFile(path.join(ui, 'index.html'), 'utf8'), index);
console.log('INSTALLED_UI_OK');
