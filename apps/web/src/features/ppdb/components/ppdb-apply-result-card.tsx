import { CheckCircle2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { printPpdbCard } from '../print-ppdb-card';
import type { PublicPpdbState } from './use-public-ppdb-state';

export function PpdbApplyResultCard({ ppdb }: { ppdb: PublicPpdbState }) {
  const {
    applyResult,
    gender,
    guardianName,
    nisn,
    previousSchool,
    setApplyResult,
    setFullName,
    setGuardianName,
    setNisn,
    terms,
  } = ppdb;
  if (!applyResult) return null;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2 text-emerald-600">
          <CheckCircle2 className="size-6" />
          <CardTitle>Pendaftaran Berhasil Dikirim</CardTitle>
        </div>
        <CardDescription>
          Simpan Nomor Pendaftaran dan Kode Akses berikut untuk memeriksa hasil seleksi.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/40 p-4 sm:grid-cols-2">
          <div>
            <div className="text-xs text-muted-foreground">Nomor Pendaftaran</div>
            <div className="font-mono text-lg font-bold">{applyResult.registrationNo}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Kode Akses (PIN)</div>
            <div className="font-mono text-lg font-bold">{applyResult.accessCode}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Nama Calon Siswa</div>
            <div className="font-medium">{applyResult.fullName}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Gelombang</div>
            <div className="font-medium">{applyResult.periodName}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={() =>
              printPpdbCard({
                letterhead: ppdb.data?.letterhead,
                majorLabel: terms.major,
                schoolName: applyResult.schoolName,
                registrationNo: applyResult.registrationNo,
                accessCode: applyResult.accessCode,
                fullName: applyResult.fullName,
                nisn: nisn || null,
                gender,
                previousSchool: previousSchool || null,
                guardianName,
                periodName: applyResult.periodName,
                trackName: applyResult.trackName,
                majorName: applyResult.majorName,
                status: 'SUBMITTED',
                submittedAt: applyResult.submittedAt,
              })
            }
          >
            <Printer className="size-4" aria-hidden="true" />
            Cetak Bukti Pendaftaran
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setApplyResult(null);
              setFullName('');
              setNisn('');
              setGuardianName('');
            }}
          >
            Daftarkan Siswa Lain
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
