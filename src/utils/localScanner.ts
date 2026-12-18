import type { ProjectFile } from '../types/project';

export interface ScannedFileEntry {
  relativePath: string;
  name: string;
  sizeBytes: number;
  lastModified: string;
  previewSnippet?: string;
}

export interface ParsedGitCheckpoint {
  branch?: string;
  commitHash?: string;
  commitMessage?: string;
}

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'bin', 'obj', '.vs', '.idea']);
const TEXT_EXTENSIONS = new Set([
  'md',
  'txt',
  'js',
  'cjs',
  'mjs',
  'ts',
  'tsx',
  'cs',
  'json',
  'css',
  'html',
  'yml',
  'yaml',
]);
const MAX_PREVIEW_BYTES = 16 * 1024;
const MAX_SCANNED_NEW_FILES = 1500;

export function parseGitHeadAndLog(headText?: string, logTail?: string): ParsedGitCheckpoint {
  const result: ParsedGitCheckpoint = {};
  if (headText) {
    const trimmed = headText.trim();
    const refMatch = trimmed.match(/^ref:\s*refs\/heads\/(.+)$/i);
    if (refMatch) {
      result.branch = refMatch[1].trim();
    } else if (/^[0-9a-f]{7,40}$/i.test(trimmed)) {
      result.commitHash = trimmed.slice(0, 8);
    }
  }

  if (logTail) {
    const lines = logTail
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const lastLine = lines[lines.length - 1];
    if (lastLine) {
      const parts = lastLine.split('\t');
      const header = parts[0] ?? '';
      const headerTokens = header.split(' ');
      if (headerTokens.length >= 2 && /^[0-9a-f]{7,40}$/i.test(headerTokens[1])) {
        result.commitHash = headerTokens[1].slice(0, 8);
      }
      if (parts[1]) {
        result.commitMessage = parts[1].trim().replace(/^commit(?:\s*\([^)]+\))?:\s*/i, '');
      }
    }
  }

  return result;
}

export function mergeScannedFilesIntoRegistry(
  existingFiles: ProjectFile[],
  scannedEntries: ScannedFileEntry[],
  projectRoot: string,
  scanTimeIso: string,
  scanSource: 'browser_picker' | 'windows_gateway',
): {
  files: ProjectFile[];
  verifiedCount: number;
  addedCount: number;
  missingSeededCount: number;
} {
  const normalizedRoot = projectRoot.replace(/[\\/]+$/, '');
  const byRelPath = new Map<string, ScannedFileEntry>();
  for (const entry of scannedEntries) {
    const rel = entry.relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
    byRelPath.set(rel.toLowerCase(), { ...entry, relativePath: rel });
  }

  let verifiedCount = 0;
  let missingSeededCount = 0;
  const matchedKeys = new Set<string>();

  const updatedExisting: ProjectFile[] = existingFiles.map((file) => {
    const key = file.relativePath.replace(/\\/g, '/').toLowerCase();
    const match = byRelPath.get(key);
    if (match) {
      matchedKeys.add(key);
      verifiedCount++;
      return {
        ...file,
        lastModified: match.lastModified,
        lastScanned: scanTimeIso,
        sizeBytes: match.sizeBytes,
        previewSnippet: match.previewSnippet ?? file.previewSnippet,
        verificationState: 'verified_by_gateway',
        gitStatus: scanSource === 'browser_picker' ? 'Verified (Folder Scan)' : file.gitStatus,
      };
    }

    if (scanSource === 'browser_picker' && (file.verificationState === 'seeded_reference' || file.verificationState === 'verified_by_gateway')) {
      missingSeededCount++;
      return {
        ...file,
        lastScanned: scanTimeIso,
        verificationState: 'missing',
      };
    }

    return {
      ...file,
      lastScanned: scanTimeIso,
    };
  });

  const discovered: ProjectFile[] = [];
  for (const [key, entry] of byRelPath.entries()) {
    if (matchedKeys.has(key)) continue;
    if (discovered.length >= MAX_SCANNED_NEW_FILES) break;

    const parts = entry.relativePath.split('/');
    const name = parts[parts.length - 1] || entry.name;
    const ext = name.includes('.') ? name.split('.').pop()?.toLowerCase() || 'file' : 'file';
    if (!TEXT_EXTENSIONS.has(ext) && ext !== 'sln' && ext !== 'csproj') continue;

    const folder = parts.length > 1 ? parts.slice(0, -1).join('/') : 'root';
    discovered.push({
      id: `file-scan-${key.replace(/[^a-z0-9]/gi, '-').slice(0, 48)}`,
      name,
      relativePath: entry.relativePath,
      fullPath: `${normalizedRoot}\\${entry.relativePath.replace(/\//g, '\\')}`,
      folder,
      fileType: ext,
      descriptionAr: `ملف مكتشف محلياً (${Math.max(1, Math.round(entry.sizeBytes / 1024))} KB)`,
      descriptionEn: `Locally discovered file (${Math.max(1, Math.round(entry.sizeBytes / 1024))} KB)`,
      relatedTaskIds: [],
      lastModified: entry.lastModified,
      lastScanned: scanTimeIso,
      sizeBytes: entry.sizeBytes,
      previewSnippet: entry.previewSnippet,
      verificationState: 'verified_by_gateway',
    });
    verifiedCount++;
  }

  return {
    files: [...updatedExisting, ...discovered],
    verifiedCount,
    addedCount: discovered.length,
    missingSeededCount,
  };
}

interface DirectoryPickerHandle {
  kind: 'directory' | 'file';
  name: string;
  entries?: () => AsyncIterable<[string, DirectoryPickerHandle]>;
  getFile?: () => Promise<File>;
  getDirectoryHandle?: (name: string) => Promise<DirectoryPickerHandle>;
  getFileHandle?: (name: string) => Promise<DirectoryPickerHandle>;
}

export function supportsDirectoryPicker(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function';
}

async function readSmallFileText(file: File): Promise<string | undefined> {
  const ext = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() || '' : '';
  if (!TEXT_EXTENSIONS.has(ext) && file.name !== 'HEAD') return undefined;
  const slice = file.slice(0, MAX_PREVIEW_BYTES);
  return await slice.text();
}

export async function scanViaDirectoryPicker(): Promise<{
  folderName: string;
  entries: ScannedFileEntry[];
  gitCheckpoint: ParsedGitCheckpoint;
}> {
  const picker = (window as unknown as {
    showDirectoryPicker: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<DirectoryPickerHandle>;
  }).showDirectoryPicker;

  const rootHandle = await picker({ mode: 'read' });
  const entries: ScannedFileEntry[] = [];

  const walk = async (dir: DirectoryPickerHandle, prefix: string) => {
    if (!dir.entries) return;
    for await (const [name, handle] of dir.entries()) {
      if (handle.kind === 'directory') {
        if (IGNORED_DIRS.has(name)) continue;
        await walk(handle, prefix ? `${prefix}/${name}` : name);
      } else if (handle.kind === 'file' && handle.getFile) {
        const file = await handle.getFile();
        const relativePath = prefix ? `${prefix}/${name}` : name;
        const previewSnippet = entries.length < 150 ? await readSmallFileText(file) : undefined;
        entries.push({
          relativePath,
          name,
          sizeBytes: file.size,
          lastModified: new Date(file.lastModified).toISOString(),
          previewSnippet,
        });
      }
    }
  };

  await walk(rootHandle, '');

  let headText: string | undefined;
  let logTail: string | undefined;
  try {
    if (rootHandle.getDirectoryHandle) {
      const gitDir = await rootHandle.getDirectoryHandle('.git');
      if (gitDir.getFileHandle) {
        const headHandle = await gitDir.getFileHandle('HEAD');
        if (headHandle.getFile) {
          headText = await (await headHandle.getFile()).text();
        }
      }
      if (gitDir.getDirectoryHandle) {
        const logsDir = await gitDir.getDirectoryHandle('logs');
        if (logsDir.getFileHandle) {
          const logHandle = await logsDir.getFileHandle('HEAD');
          if (logHandle.getFile) {
            const logFile = await logHandle.getFile();
            const start = Math.max(0, logFile.size - 4096);
            logTail = await logFile.slice(start).text();
          }
        }
      }
    }
  } catch {
    // .git folder absent or inaccessible; skip gracefully
  }

  return {
    folderName: rootHandle.name,
    entries,
    gitCheckpoint: parseGitHeadAndLog(headText, logTail),
  };
}

export async function scanViaFileList(fileList: FileList): Promise<{
  folderName: string;
  entries: ScannedFileEntry[];
  gitCheckpoint: ParsedGitCheckpoint;
}> {
  const files = Array.from(fileList);
  const firstRel = (files[0] as File & { webkitRelativePath?: string })?.webkitRelativePath || '';
  const folderName = firstRel.includes('/') ? firstRel.split('/')[0] : 'Brain-Studio-Recovery';
  const entries: ScannedFileEntry[] = [];

  let headText: string | undefined;
  let logTail: string | undefined;

  for (const file of files) {
    const rawRel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const withoutRoot = rawRel.includes('/') ? rawRel.slice(rawRel.indexOf('/') + 1) : rawRel;
    if (!withoutRoot) continue;

    if (withoutRoot === '.git/HEAD') {
      headText = await file.text();
      continue;
    }
    if (withoutRoot === '.git/logs/HEAD') {
      const start = Math.max(0, file.size - 4096);
      logTail = await file.slice(start).text();
      continue;
    }

    const segments = withoutRoot.split('/');
    if (segments.some((seg) => IGNORED_DIRS.has(seg))) continue;

    const previewSnippet = entries.length < 150 ? await readSmallFileText(file) : undefined;
    entries.push({
      relativePath: withoutRoot,
      name: file.name,
      sizeBytes: file.size,
      lastModified: new Date(file.lastModified).toISOString(),
      previewSnippet,
    });
  }

  return {
    folderName,
    entries,
    gitCheckpoint: parseGitHeadAndLog(headText, logTail),
  };
}
