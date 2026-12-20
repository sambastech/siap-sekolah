import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  INSTALLER_FILE,
  INSTALLER_VERSION_RE,
  PACKAGE_JSON_FILES,
  ROOT_DIR,
  SEMVER_RE,
  readProjectVersions,
} from './check-version.mjs';

function printUsage() {
  console.log('Penggunaan: pnpm release <versi-semver> [--dry-run]');
  console.log('Contoh    : pnpm release 0.1.0-beta.2');
  console.log('            pnpm release 0.1.0 --dry-run');
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const rawVersion = args.find((arg) => !arg.startsWith('-'));

  if (!rawVersion || args.includes('--help') || args.includes('-h')) {
    printUsage();
    process.exit(rawVersion ? 0 : 1);
  }

  const nextVersion = rawVersion.startsWith('v') ? rawVersion.slice(1) : rawVersion;
  if (!SEMVER_RE.test(nextVersion)) {
    console.error(`[release] Format SemVer tidak valid: "${rawVersion}"`);
    printUsage();
    process.exit(1);
  }

  const currentVersions = readProjectVersions();
  const modeLabel = dryRun ? '[DRY-RUN] ' : '';

  for (const relPath of PACKAGE_JSON_FILES) {
    const absPath = path.join(ROOT_DIR, relPath);
    const raw = readFileSync(absPath, 'utf8');
    const pkg = JSON.parse(raw);
    const prev = pkg.version;
    pkg.version = nextVersion;

    if (!dryRun) {
      writeFileSync(absPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
    }
    console.log(`${modeLabel}Update ${relPath}: ${prev} -> ${nextVersion}`);
  }

  const installerPath = path.join(ROOT_DIR, INSTALLER_FILE);
  if (existsSync(installerPath)) {
    const installerRaw = readFileSync(installerPath, 'utf8');
    const match = installerRaw.match(INSTALLER_VERSION_RE);
    if (!match) {
      console.error(`[release] INSTALLER_VERSION tidak ditemukan pada ${INSTALLER_FILE}`);
      process.exit(1);
    }
    const updatedInstaller = installerRaw.replace(
      INSTALLER_VERSION_RE,
      `INSTALLER_VERSION="${nextVersion}"`,
    );
    if (!dryRun) {
      writeFileSync(installerPath, updatedInstaller, 'utf8');
    }
    console.log(`${modeLabel}Update ${INSTALLER_FILE}: ${match[1]} -> ${nextVersion}`);
  }

  const changelogPath = path.join(ROOT_DIR, 'CHANGELOG.md');
  const changelogRaw = readFileSync(changelogPath, 'utf8');
  const hasChangelogEntry = changelogRaw.includes(`## [${nextVersion}]`);

  if (!hasChangelogEntry) {
    console.warn(
      `\n[peringatan] CHANGELOG.md belum memiliki bagian "## [${nextVersion}]". Pastikan Anda menambahkannya sebelum commit rilis.`,
    );
  }

  console.log('\nLangkah berikutnya untuk menyelesaikan rilis:');
  if (!hasChangelogEntry) {
    console.log(`  1. Tambahkan catatan perubahan "## [${nextVersion}]" di CHANGELOG.md`);
  }
  console.log('  - Verifikasi perubahan: pnpm version:check && git diff');
  console.log(
    '  - Commit rilis        : git add package.json apps/web/package.json apps/api/package.json CHANGELOG.md && git commit -m "chore(release): v' +
      nextVersion +
      '"',
  );
  console.log(`  - Buat tag Git        : git tag -a v${nextVersion} -m "Release v${nextVersion}"`);
  console.log(`  - Push saat siap      : git push origin main --follow-tags`);
  if (currentVersions[0]?.version === nextVersion) {
    console.log(`\nCatatan: versi sebelumnya sudah ${nextVersion}.`);
  }
}

main();
