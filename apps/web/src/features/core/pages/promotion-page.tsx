import { AlertTriangle, Info, Users } from 'lucide-react';

import { PageHeader } from '@/components/layout/page-header';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

import { Card, CardContent } from '@/components/ui/card';

import { PromotionCandidatesCard } from '../components/promotion-candidates-card';
import { PromotionConfirmDialog } from '../components/promotion-confirm-dialog';
import { PromotionSourceCard } from '../components/promotion-source-card';
import { PromotionTargetCard } from '../components/promotion-target-card';
import { usePromotionState } from '../components/use-promotion-state';

export function Component() {
  const promotion = usePromotionState();
  const {
    terms,
    topGrade,
    secondGrade,
    sourceClassroomId,
    sourceYearObj,
    sourceClassroomObj,
    blockingHigherGrade,
  } = promotion;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kenaikan kelas & kelulusan"
        description={`Urutkan proses dari tingkat akhir (luluskan ${topGrade} terlebih dahulu, lalu naikkan ${secondGrade} → ${topGrade}, dan seterusnya).`}
      />

      <Alert>
        <Info className="size-4" aria-hidden="true" />
        <AlertTitle>Aturan keamanan kenaikan kelas</AlertTitle>
        <AlertDescription>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-xs sm:text-sm">
            <li>
              Pada mode <strong>Naik kelas</strong>, tahun ajaran tujuan otomatis dikunci ke tahun
              ajaran yang lebih baru dan kelas tujuan disaring <strong>sejalur</strong> (tingkat +1
              {terms.usesMajors ? <>&amp; {terms.major.toLowerCase()} yang sama</> : null}) agar
              tidak salah sasaran.
            </li>
            <li>
              <strong>Urutan wajib dari tingkat tertinggi:</strong> tingkat akhir ({topGrade}) harus
              diluluskan dulu sebelum tingkat di bawahnya dinaikkan ke tahun ajaran baru.
            </li>
            <li>
              Untuk pindah kelas paralel di tahun yang sama atau koreksi penempatan, pilih mode{' '}
              <strong>Pindah rombel / koreksi</strong>.
            </li>
          </ul>
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PromotionSourceCard promotion={promotion} />

        <PromotionTargetCard promotion={promotion} />
      </div>

      {blockingHigherGrade && (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertTitle>Urutan kenaikan kelas belum memenuhi syarat</AlertTitle>
          <AlertDescription>
            Masih ada <strong>{blockingHigherGrade.count} siswa aktif</strong> di tingkat{' '}
            <strong>{blockingHigherGrade.gradeName}</strong> ({sourceYearObj?.name}) yang belum
            diluluskan atau dinaikkan. Silakan proses tingkat{' '}
            <strong>{blockingHigherGrade.gradeName}</strong> terlebih dahulu sebelum menaikkan kelas{' '}
            {sourceClassroomObj?.name}.
          </AlertDescription>
        </Alert>
      )}

      {!sourceClassroomId ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Users className="size-10 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">Belum ada kelas asal yang dipilih</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Pilih Tahun Ajaran Asal dan Kelas Asal pada <strong>Langkah 1</strong> di atas untuk
              menampilkan daftar siswa yang dapat diproses.
            </p>
          </CardContent>
        </Card>
      ) : (
        <PromotionCandidatesCard promotion={promotion} />
      )}

      <PromotionConfirmDialog promotion={promotion} />
    </div>
  );
}
