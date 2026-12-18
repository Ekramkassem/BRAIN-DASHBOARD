#!/usr/bin/env node
/**
 * BRAIN Studio Control Center — Read-Only Local Windows Gateway
 *
 * Usage (Windows PowerShell / CMD, Node.js >= 18):
 *   set BRAIN_PROJECT_ROOT=C:\Users\YOSIF\Documents\ChatGPT\NT8 scalping brain\Brain-Studio-Recovery
 *   node scripts/brain-windows-gateway.mjs
 *
 * Exposes read-only endpoints on http://127.0.0.1:4190 for the browser dashboard:
 *   GET /gateway/v1/health
 *   GET /gateway/v1/project/scan?root=<path>
 *   GET /gateway/v1/git/status?root=<path>
 *   GET /gateway/v1/files/metadata?path=<fullPath>
 *   GET /gateway/v1/files/preview?path=<fullPath>
 *   GET /gateway/v1/tests/receipts
 *   GET /gateway/v1/agents/status
 */

import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const PORT = Number(process.env.BRAIN_GATEWAY_PORT || 4190);
const HOST = process.env.BRAIN_GATEWAY_HOST || '127.0.0.1';
const ALLOWED_ROOT = path.resolve(
  process.env.BRAIN_PROJECT_ROOT ||
    'C:\\Users\\YOSIF\\Documents\\ChatGPT\\NT8 scalping brain\\Brain-Studio-Recovery',
);

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'bin', 'obj', '.vs']);
const PREVIEW_EXTS = new Set(['.md', '.txt', '.js', '.cjs', '.mjs', '.ts', '.tsx', '.cs', '.json']);
const MAX_SCAN_FILES = 160;
const MAX_PREVIEW_BYTES = 16 * 1024;

function isInsideRoot(targetPath) {
  const resolved = path.resolve(targetPath);
  const rootWithSep = ALLOWED_ROOT.endsWith(path.sep) ? ALLOWED_ROOT : ALLOWED_ROOT + path.sep;
  if (process.platform === 'win32') {
    return (
      resolved.toLowerCase() === ALLOWED_ROOT.toLowerCase() ||
      resolved.toLowerCase().startsWith(rootWithSep.toLowerCase())
    );
  }
  return resolved === ALLOWED_ROOT || resolved.startsWith(rootWithSep);
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
  });
  res.end(JSON.stringify(payload));
}

async function scanDirectory(rootDir) {
  const discoveredFiles = [];

  async function walk(currentDir, prefix) {
    if (discoveredFiles.length >= MAX_SCAN_FILES) return;
    let entries = [];
    try {
      entries = await fs.readdir(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (discoveredFiles.length >= MAX_SCAN_FILES) break;
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        await walk(path.join(currentDir, entry.name), prefix ? `${prefix}/${entry.name}` : entry.name);
      } else if (entry.isFile()) {
        const fullPath = path.join(currentDir, entry.name);
        const relPath = prefix ? `${prefix}/${entry.name}` : entry.name;
        const ext = path.extname(entry.name).toLowerCase();
        const fileType = ext.replace(/^\./, '') || 'file';

        try {
          const stat = await fs.stat(fullPath);
          let previewSnippet;
          if (PREVIEW_EXTS.has(ext) && stat.size <= 512 * 1024 && discoveredFiles.length < 100) {
            const handle = await fs.open(fullPath, 'r');
            try {
              const buf = Buffer.alloc(Math.min(stat.size, MAX_PREVIEW_BYTES));
              await handle.read(buf, 0, buf.length, 0);
              previewSnippet = buf.toString('utf8');
            } finally {
              await handle.close();
            }
          }

          discoveredFiles.push({
            id: `file-gw-${relPath.replace(/[^a-z0-9]/gi, '-').slice(0, 48)}`,
            name: entry.name,
            relativePath: relPath,
            fullPath,
            folder: prefix || 'root',
            fileType,
            descriptionAr: `ملف مفحوص عبر بوابة ويندوز (${Math.max(1, Math.round(stat.size / 1024))} KB)`,
            descriptionEn: `Verified via Windows Gateway (${Math.max(1, Math.round(stat.size / 1024))} KB)`,
            relatedTaskIds: [],
            sizeBytes: stat.size,
            lastModified: stat.mtime.toISOString(),
            lastScanned: new Date().toISOString(),
            previewSnippet,
            verificationState: 'verified_by_gateway',
          });
        } catch {
          // Skip unreadable files cleanly
        }
      }
    }
  }

  await walk(rootDir, '');
  return discoveredFiles;
}

async function readGitStatus(rootDir) {
  try {
    const { stdout: branchOut } = await execFileAsync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: rootDir,
      timeout: 3000,
    });
    const { stdout: logOut } = await execFileAsync('git', ['log', '-n', '1', '--pretty=format:%h%x09%s'], {
      cwd: rootDir,
      timeout: 3000,
    });
    const { stdout: porcelain } = await execFileAsync('git', ['status', '--porcelain'], {
      cwd: rootDir,
      timeout: 3000,
    });
    const [commitHash = '', commitMessage = ''] = logOut.trim().split('\t');
    const dirtyFiles = porcelain
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 50);

    return {
      verified: true,
      branch: branchOut.trim(),
      commitHash: commitHash.trim(),
      commitMessage: commitMessage.trim(),
      dirtyFiles,
    };
  } catch (err) {
    return {
      verified: false,
      error: err instanceof Error ? err.message : 'Git status unavailable in folder.',
    };
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (req.method !== 'GET') {
    sendJson(res, 405, { ok: false, error: 'Read-only Gateway accepts GET requests only.' });
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);

  if (reqUrl.pathname === '/gateway/v1/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'brain-windows-gateway',
      version: '1.0.0',
      projectRoot: ALLOWED_ROOT,
      configured: true,
      reachable: true,
    });
    return;
  }

  if (reqUrl.pathname === '/gateway/v1/project/scan') {
    const requestedRoot = reqUrl.searchParams.get('root') || ALLOWED_ROOT;
    if (!isInsideRoot(requestedRoot)) {
      sendJson(res, 403, { verified: false, discoveredFiles: [], error: 'Requested root is outside ALLOWED_ROOT.' });
      return;
    }
    try {
      const stat = await fs.stat(requestedRoot);
      if (!stat.isDirectory()) {
        sendJson(res, 400, { verified: false, discoveredFiles: [], error: 'Root path is not a directory.' });
        return;
      }
      const discoveredFiles = await scanDirectory(requestedRoot);
      sendJson(res, 200, { verified: true, discoveredFiles });
    } catch (err) {
      sendJson(res, 404, {
        verified: false,
        discoveredFiles: [],
        error: err instanceof Error ? err.message : 'Directory not found.',
      });
    }
    return;
  }

  if (reqUrl.pathname === '/gateway/v1/git/status') {
    const requestedRoot = reqUrl.searchParams.get('root') || ALLOWED_ROOT;
    if (!isInsideRoot(requestedRoot)) {
      sendJson(res, 403, { verified: false, error: 'Requested root is outside ALLOWED_ROOT.' });
      return;
    }
    const gitStatus = await readGitStatus(requestedRoot);
    sendJson(res, 200, gitStatus);
    return;
  }

  if (reqUrl.pathname === '/gateway/v1/files/metadata') {
    const targetPath = reqUrl.searchParams.get('path') || '';
    if (!targetPath || !isInsideRoot(targetPath)) {
      sendJson(res, 403, { verified: false, exists: false, error: 'Path is outside ALLOWED_ROOT.' });
      return;
    }
    try {
      const stat = await fs.stat(targetPath);
      sendJson(res, 200, {
        verified: true,
        exists: true,
        sizeBytes: stat.size,
        lastModified: stat.mtime.toISOString(),
      });
    } catch {
      sendJson(res, 200, { verified: true, exists: false });
    }
    return;
  }

  if (reqUrl.pathname === '/gateway/v1/files/preview') {
    const targetPath = reqUrl.searchParams.get('path') || '';
    if (!targetPath || !isInsideRoot(targetPath)) {
      sendJson(res, 403, { verified: false, error: 'Path is outside ALLOWED_ROOT.' });
      return;
    }
    try {
      const handle = await fs.open(targetPath, 'r');
      try {
        const stat = await handle.stat();
        const buf = Buffer.alloc(Math.min(stat.size, MAX_PREVIEW_BYTES));
        await handle.read(buf, 0, buf.length, 0);
        sendJson(res, 200, { verified: true, content: buf.toString('utf8') });
      } finally {
        await handle.close();
      }
    } catch (err) {
      sendJson(res, 404, {
        verified: false,
        error: err instanceof Error ? err.message : 'Unable to read file.',
      });
    }
    return;
  }

  if (reqUrl.pathname === '/gateway/v1/tests/receipts') {
    sendJson(res, 200, { verified: true, runs: [] });
    return;
  }

  if (reqUrl.pathname === '/gateway/v1/agents/status') {
    sendJson(res, 200, { verified: true, agents: [] });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Unknown gateway endpoint.' });
});

server.listen(PORT, HOST, () => {
  console.log(`BRAIN Studio Read-Only Windows Gateway listening on http://${HOST}:${PORT}`);
  console.log(`Allowed project root: ${ALLOWED_ROOT}`);
});
