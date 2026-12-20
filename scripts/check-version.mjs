import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const ROOT_DIR = path.resolve(import.meta.dirname, '..');

export const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

export const PACKAGE_JSON_FILES = [
  'package.json',
  'apps/web/package.json',
  'apps/api/package.json',
];

export const INSTALLER_FILE = 'install.sh';
export const INSTALLER_VERSION_RE = /^INSTALLER_VERSION="([^"\r\n]+)"/m;

export function readProjectVersions() {
  const entries = [];

  for (const relPath of PACKAGE_JSON_FILES) {
    const absPath = path.join(ROOT_DIR, relPath);
    const pkg = JSON.parse(readFileSync(absPath, 'utf8'));
    entries.push({ file: relPath, version: pkg.version ?? '' });
  }

  const installerPath = path.join(ROOT_DIR, INSTALLER_FILE);
  if (existsSync(installerPath)) {
    const installerContent = readFileSync(installerPath, 'utf8');
    const match = installerContent.match(INSTALLER_VERSION_RE);
    entries.push({ file: INSTALLER_FILE, version: match ? match[1] : '' });
  }

  return entries;
}

function parseTagArg(argv) {
  const idx = argv.indexOf('--tag');
  if (idx !== -1) {
    return argv[idx + 1] ?? '';
  }
  if (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME) {
    return process.env.GITHUB_REF_NAME;
  }
  return '';
}

function main() {
  const entries = readProjectVersions();
  const expected = entries[0]?.version ?? '';
  let hasError = false;

  for (const entry of entries) {
    if (!entry.version) {
      console.error(`[version:check] Versi tidak ditemukan pada ${entry.file}`);
      hasError = true;
      continue;
    }
    if (!SEMVER_RE.test(entry.version)) {
      console.error(
        `[version:check] Format SemVer tidak valid pada ${entry.file}: ${entry.version}`,
      );
      hasError = true;
    }
    if (entry.version !== expected) {
      console.error(
        `[version:check] Versi tidak sinkron pada ${entry.file}: "${entry.version}" (seharusnya "${expected}")`,
      );
      hasError = true;
    }
  }

  const tag = parseTagArg(process.argv.slice(2));
  if (tag) {
    const normalizedTag = tag.startsWith('v') ? tag.slice(1) : tag;
    if (normalizedTag !== expected) {
      console.error(
        `[version:check] Tag Git "${tag}" tidak cocok dengan versi proyek "${expected}"`,
      );
      hasError = true;
    }
  }

  if (hasError) {
    process.exit(1);
  }

  const tagInfo = tag ? ` (cocok dengan tag ${tag})` : '';
  console.log(`[version:check] OK — semua file sinkron pada versi ${expected}${tagInfo}`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
