import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUTPUT_FILE = path.join(ROOT, 'docs', 'FILE_STRUCTURE.md');
const COMMENT_COL = 52;

const IGNORE_NAMES = new Set([
  '.git',
  'node_modules',
  'dist',
  'coverage',
  'generated',
  'storage',
  '.turbo',
  '.cache',
]);

const TARGET_TREES = [
  { title: 'Backend (`apps/api/src`)', rel: 'apps/api/src' },
  { title: 'Frontend (`apps/web/src`)', rel: 'apps/web/src' },
  {
    title: 'Infrastruktur & Skrip (`docker`, `deploy`, `scripts`)',
    rels: ['docker', 'deploy', 'scripts'],
  },
];

const EXACT_DESCRIPTIONS = {
  'apps/api/src/main.ts': 'Entry point server NestJS & middleware Express',
  'apps/api/src/app.module.ts': 'Root module NestJS & registrasi Global Guards',
  'apps/api/src/bootstrap': 'Inisialisasi aplikasi, error filter, & bootstrap sekolah',
  'apps/api/src/cli': 'Perintah CLI operasional (create-school, sync-catalog, dll.)',
  'apps/api/src/common': 'Decorator, pipe, pagination, rate-limit, & util bersama',
  'apps/api/src/config': 'Validasi variabel lingkungan (.env) & konfigurasi global',
  'apps/api/src/health': 'Endpoint cek kesehatan server (/api/health)',
  'apps/api/src/modules': 'Modul bisnis & sistem backend (Resource-Sliced)',
  'apps/api/src/prisma': 'PrismaService & koneksi PostgreSQL',
  'apps/web/src/main.tsx': 'Entry point aplikasi React',
  'apps/web/src/router.tsx': 'Konfigurasi routing React Router (admin, portal, publik)',
  'apps/web/src/index.css': 'Konfigurasi tema Tailwind CSS v4 & variabel gaya',
  'apps/web/src/app': 'Halaman global (not-found, error boundary)',
  'apps/web/src/components': 'Komponen UI bersama (shadcn/ui, layout, DataTable, picker)',
  'apps/web/src/config': 'Registry modul, navigasi sidebar, & metadata modul',
  'apps/web/src/features': 'Fitur UI per modul (1-to-1 dengan backend)',
  'apps/web/src/hooks': 'Custom React hooks bersama (debounce, url-state, dll.)',
  'apps/web/src/lib': 'HTTP client (api.ts), formatter, cetak dokumen, & SEO',
  'docker/api.Dockerfile': 'Image Docker produksi backend API',
  'docker/web.Dockerfile': 'Image Docker produksi frontend Web + Nginx',
  'docker/nginx.conf': 'Konfigurasi Nginx untuk SPA & reverse proxy API',
  'docker/web-entrypoint.sh': 'Entrypoint runtime container web',
  'deploy/Caddyfile': 'Konfigurasi reverse proxy & HTTPS otomatis Caddy',
  'deploy/reset-demo.sh': 'Skrip reset berkala lingkungan demo',
  'scripts/backup-to-manggavps.sh': 'Backup atomik harian PostgreSQL & storage ke manggavps (latest only)',
  'scripts/release.mjs': 'Otomatisasi sinkronisasi versi rilis SemVer',
  'scripts/check-version.mjs': 'Validasi kesamaan versi di package.json & tag Git',
  'scripts/generate-structure-doc.mjs': 'Generator otomatis dokumentasi docs/FILE_STRUCTURE.md',
};

const DIR_DESCRIPTIONS = {
  dto: 'Validasi input DTO (class-validator)',
  shared: 'Helper, tipe, atau util bersama modul',
  pages: 'Halaman rute UI (*-page.tsx)',
  components: 'Komponen UI internal modul',
  guide: 'Konten artikel & flowchart panduan aplikasi',
  print: 'Template & helper cetak dokumen',
  'home-layouts': 'Preset tema beranda website sekolah',
  site: 'Komponen & halaman publik website sekolah',
  ui: 'Komponen dasar shadcn/ui',
  layout: 'Komponen tata letak shell, sidebar, & header',
  guards: 'Guard autentikasi & otorisasi',
  auth: 'Autentikasi & manajemen sesi',
};

function readInlineDocComment(absPath) {
  try {
    const firstLine = readFileSync(absPath, 'utf8').split(/\r?\n/, 1)[0] ?? '';
    const match = firstLine.match(/^(?:\/\/|#)\s*@doc\s+(.+)$/);
    return match ? match[1].trim() : null;
  } catch {
    return null;
  }
}

function describeEntry(relPath, absPath, isDir) {
  const normalized = relPath.replaceAll('\\', '/');
  if (EXACT_DESCRIPTIONS[normalized]) return EXACT_DESCRIPTIONS[normalized];

  const name = path.basename(normalized);
  if (isDir) {
    if (DIR_DESCRIPTIONS[name]) return DIR_DESCRIPTIONS[name];
    if (/^apps\/api\/src\/modules\/[^/]+$/.test(normalized)) return `Modul backend ${name}`;
    if (/^apps\/api\/src\/modules\/[^/]+\/[^/]+$/.test(normalized)) return `Resource ${name}`;
    if (/^apps\/web\/src\/features\/[^/]+$/.test(normalized)) return `Fitur frontend ${name}`;
    return '';
  }

  const inlineDoc = readInlineDocComment(absPath);
  if (inlineDoc) return inlineDoc;

  if (name.endsWith('.module.ts')) {
    return /^apps\/api\/src\/modules\/[^/]+\/[^/]+\.module\.ts$/.test(normalized)
      ? 'Induk modul NestJS'
      : 'Sub-modul NestJS';
  }
  if (name.endsWith('.controller.ts')) return 'Endpoint HTTP & guard akses';
  if (name.endsWith('.service.spec.ts') || name.endsWith('.spec.ts')) return 'Unit test';
  if (name.endsWith('.service.ts')) return 'Logika bisnis & query Prisma';
  if (name.endsWith('.dto.ts')) return 'Validasi input DTO (class-validator)';
  if (name.endsWith('.guard.ts')) return 'Guard autentikasi / otorisasi';
  if (name.endsWith('.pipe.ts')) return 'Pipe validasi parameter';
  if (name.endsWith('.decorator.ts')) return 'Custom decorator NestJS';
  if (name.endsWith('-page.tsx') || name === 'landing-page-v1.tsx') return 'Halaman rute UI';
  if (name === 'module.tsx') return 'Registrasi menu sidebar & lazy routes';
  if (name === 'api.ts' || name.endsWith('.api.ts') || name.endsWith('-api.ts')) {
    return 'Pemanggilan HTTP ke backend API';
  }
  if (name === 'hooks.ts' || name.startsWith('use-')) return 'React / TanStack Query hooks';
  if (name === 'types.ts' || name.endsWith('.types.ts')) return 'Tipe TypeScript & konstanta';
  if (name.startsWith('print-')) return 'Helper cetak dokumen';
  if (normalized.includes('/components/ui/') && name.endsWith('.tsx')) return 'Komponen dasar UI';
  if (normalized.includes('/components/') && name.endsWith('.tsx')) return 'Komponen UI internal';
  if (name.endsWith('.d.ts')) return 'Deklarasi tipe TypeScript';
  if (name.endsWith('.sql')) return 'Skrip SQL database';
  if (name.endsWith('.sh')) return 'Skrip shell operasional';
  return '';
}

function formatLine(treePart, desc) {
  if (!desc) return treePart;
  const pad = Math.max(2, COMMENT_COL - treePart.length);
  return `${treePart}${' '.repeat(pad)}# ${desc}`;
}

function renderTree(absDir, relDir, prefix = '') {
  const entries = readdirSync(absDir, { withFileTypes: true })
    .filter((e) => !IGNORE_NAMES.has(e.name))
    .sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  const lines = [];
  entries.forEach((entry, idx) => {
    const isLast = idx === entries.length - 1;
    const branch = isLast ? '└── ' : '├── ';
    const suffix = entry.isDirectory() ? '/' : '';
    const childRel = `${relDir}/${entry.name}`;
    const childAbs = path.join(absDir, entry.name);
    const desc = describeEntry(childRel, childAbs, entry.isDirectory());

    lines.push(formatLine(`${prefix}${branch}${entry.name}${suffix}`, desc));
    if (entry.isDirectory()) {
      const nextPrefix = prefix + (isLast ? '    ' : '│   ');
      lines.push(...renderTree(childAbs, childRel, nextPrefix));
    }
  });
  return lines;
}

function buildSection(title, relPaths) {
  const blocks = relPaths.map((rel) => {
    const abs = path.join(ROOT, rel);
    const lines = [`${rel}/`, ...renderTree(abs, rel)];
    return '```text\n' + lines.join('\n') + '\n```';
  });
  return `## ${title}\n\n${blocks.join('\n\n')}`;
}

function main() {
  const sections = TARGET_TREES.map((t) => buildSection(t.title, t.rels ? t.rels : [t.rel]));

  const content = [
    '# Struktur Folder & File Lengkap — SIAP Sekolah',
    '',
    '> **File ini dibuat otomatis** oleh `pnpm docs:structure` ([scripts/generate-structure-doc.mjs](../scripts/generate-structure-doc.mjs)).',
    '> Jangan mengedit manual; jalankan `pnpm docs:structure` sebelum push (atau biarkan GitHub Actions memperbaruinya otomatis).',
    '> Untuk penjelasan kustom pada file tertentu, tambahkan `// @doc <penjelasan>` di baris pertama file tersebut.',
    '',
    'Lihat penjelasan arsitektur dan konvensi penamaan di [ARCHITECTURE.md](ARCHITECTURE.md).',
    '',
    ...sections,
    '',
  ].join('\n');

  writeFileSync(OUTPUT_FILE, content, 'utf8');
  console.log(`[docs:structure] Berhasil menulis ${path.relative(ROOT, OUTPUT_FILE)}`);
}

main();
