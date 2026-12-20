import { Code2, ExternalLink, Globe, MessageCircle, Puzzle } from 'lucide-react';

import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { APP_DOMAIN, BRAND, PRIMARY_ORIGIN } from '@/lib/site-host';

const APP_FEATURES = [
  'Data Sekolah',
  'Keuangan & SPP',
  'Absensi',
  'Tabungan',
  'Website & SPMB',
  'Kepegawaian',
  'Pelanggaran',
  'Sekolah Aman',
  'Jurnal 7 KAIH',
  'Perpustakaan',
  'Buku Tamu',
  'Inventaris',
  'E-Voting OSIS',
  'Surat Menyurat',
  'Akademik & Rapor',
  'Ujian Online CBT',
  'PKL / Prakerin',
  'Alumni & Portal Siswa',
];

const WA_HREF = `https://wa.me/${BRAND.supportWa}?text=${encodeURIComponent(
  `Halo tim ${BRAND.company}, saya ingin menanyakan paket atau modul tambahan untuk ${BRAND.name}.`,
)}`;

export function Component() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tentang Aplikasi"
        description={`Informasi ${BRAND.fullName} oleh ${BRAND.company}`}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">{BRAND.fullName}</CardTitle>
              <div className="flex items-center gap-1.5">
                <Badge
                  variant="outline"
                  className="border-primary/25 bg-primary/10 font-mono text-xs text-primary"
                >
                  v{__APP_VERSION__}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {BRAND.licenseName}
                </Badge>
              </div>
            </div>
            <CardDescription>
              Platform SIAKAD multi-sekolah terpadu dengan isolasi data per sekolah
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-sm">
            <p className="leading-relaxed text-muted-foreground">
              Satu portal untuk seluruh administrasi akademik dan operasional sekolah Indonesia:
              setiap sekolah memiliki ruang data terisolasi (PostgreSQL Row-Level Security),
              subdomain dan domain kustom .sch.id, serta modul yang disesuaikan dengan paket
              langganan.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {APP_FEATURES.map((f) => (
                <Badge key={f} variant="secondary">
                  {f}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" className="w-fit">
                <a href={PRIMARY_ORIGIN} target="_blank" rel="noopener noreferrer">
                  <Globe className="size-4" aria-hidden="true" />
                  {APP_DOMAIN}
                </a>
              </Button>
              <Button asChild variant="outline" className="w-fit">
                <a href={BRAND.sourceRepoUrl} target="_blank" rel="noopener noreferrer">
                  <Code2 className="size-4" aria-hidden="true" />
                  Source Code (AGPL-3.0)
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Pengelola & Lisensi</CardTitle>
            <CardDescription>Dikelola oleh {BRAND.company}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
            <p className="leading-relaxed">
              {BRAND.name} dikembangkan dan dikelola oleh{' '}
              <strong className="text-foreground">{BRAND.company}</strong> sebagai bagian dari
              ekosistem layanan SIAP untuk pendidikan Indonesia.
            </p>
            <p className="text-xs leading-relaxed">
              Perangkat lunak ini merupakan turunan berlisensi GNU AGPL-3.0. Kode sumber lengkap
              tersedia terbuka di repositori resmi kami sesuai ketentuan Section 13 AGPL-3.0.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Puzzle className="size-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-sm font-semibold">Butuh bantuan domain .sch.id atau upgrade paket?</div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Tim {BRAND.company} siap membantu aktivasi modul tambahan, pendaftaran domain resmi
                .sch.id, dan pendampingan migrasi data Dapodik.
              </p>
            </div>
          </div>
          <Button asChild className="shrink-0">
            <a href={WA_HREF} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4" aria-hidden="true" />
              Hubungi via WhatsApp
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
