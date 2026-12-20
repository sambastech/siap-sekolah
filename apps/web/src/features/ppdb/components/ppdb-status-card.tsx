import { AlertCircle, ExternalLink, FileText, Loader2, Printer, Search } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDateId } from '@/features/core/types';
import { formatBytesKb } from '@/lib/image-compress';
import { printPpdbCard } from '../print-ppdb-card';
import { PPDB_APPLICANT_STATUS_LABELS } from '../types';
import type { PublicPpdbState } from './use-public-ppdb-state';

export function PpdbStatusCard({ ppdb }: { ppdb: PublicPpdbState }) {
  const { pin, regNo, schoolSlug, setPin, setRegNo, statusMut, statusResult, terms } = ppdb;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cek Status Pendaftaran &amp; Kelulusan</CardTitle>
        <CardDescription>
          Masukkan Nomor Pendaftaran dan Kode Akses (PIN) yang Anda terima saat mendaftar.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            statusMut.mutate({
              registrationNo: regNo.trim(),
              accessCode: pin.trim(),
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="chk-reg">Nomor Pendaftaran</Label>
            <Input
              id="chk-reg"
              required
              value={regNo}
              onChange={(e) => setRegNo(e.target.value.toUpperCase())}
              placeholder="SPMB-2026-0001"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="chk-pin">Kode Akses (PIN)</Label>
            <Input
              id="chk-pin"
              required
              value={pin}
              onChange={(e) => setPin(e.target.value.toUpperCase())}
              placeholder="6 karakter"
            />
          </div>
          <Button type="submit" disabled={statusMut.isPending}>
            {statusMut.isPending ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Search className="size-4" aria-hidden="true" />
            )}
            Cek Status
          </Button>
        </form>

        {statusMut.error && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertDescription>{statusMut.error.message}</AlertDescription>
          </Alert>
        )}

        {statusResult && (
          <div className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-xs text-muted-foreground">
                  {statusResult.registrationNo}
                </div>
                <div className="text-lg font-semibold">{statusResult.fullName}</div>
              </div>
              <Badge
                variant={
                  statusResult.status === 'ACCEPTED' || statusResult.status === 'ENROLLED'
                    ? 'default'
                    : statusResult.status === 'REJECTED'
                      ? 'destructive'
                      : 'secondary'
                }
              >
                {PPDB_APPLICANT_STATUS_LABELS[statusResult.status]}
              </Badge>
            </div>
            <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              <div>
                <span className="text-muted-foreground">Gelombang:</span> {statusResult.periodName}
              </div>
              <div>
                <span className="text-muted-foreground">Jalur:</span>{' '}
                {statusResult.trackName ?? 'Umum'}
              </div>
              {statusResult.majorName && (
                <div>
                  <span className="text-muted-foreground">{terms.major}:</span>{' '}
                  {statusResult.majorName}
                </div>
              )}
              {statusResult.announcementDate && (
                <div>
                  <span className="text-muted-foreground">Jadwal Pengumuman:</span>{' '}
                  {formatDateId(statusResult.announcementDate)}
                </div>
              )}
            </div>
            {statusResult.statusNote && (
              <div className="rounded-md bg-muted/50 p-3 text-sm">
                <strong>Catatan Panitia:</strong> {statusResult.statusNote}
              </div>
            )}
            {(statusResult.documents?.length ?? 0) > 0 && (
              <div className="flex flex-col gap-1.5 rounded-md border bg-muted/20 p-3">
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Berkas Terunggah
                </span>
                <div className="flex flex-col gap-1.5">
                  {statusResult.documents?.map((doc) => (
                    <a
                      key={doc.id}
                      href={`/api/public/ppdb/${schoolSlug}/applicants/${statusResult.registrationNo}/documents/${doc.id}?accessCode=${encodeURIComponent(pin.trim())}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 rounded border bg-background px-2.5 py-1.5 text-xs hover:bg-muted/40"
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <FileText className="size-3.5 shrink-0 text-primary" />
                        <Badge variant="outline" className="shrink-0 text-2xs">
                          {doc.docType}
                        </Badge>
                        <span className="truncate font-medium">{doc.originalName}</span>
                        <span className="shrink-0 text-muted-foreground">
                          ({formatBytesKb(doc.size)})
                        </span>
                      </span>
                      <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
                    </a>
                  ))}
                </div>
              </div>
            )}
            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  printPpdbCard({
                    letterhead: ppdb.data?.letterhead,
                    majorLabel: terms.major,
                    schoolName: statusResult.schoolName,
                    registrationNo: statusResult.registrationNo,
                    fullName: statusResult.fullName,
                    nisn: statusResult.nisn,
                    gender: statusResult.gender,
                    previousSchool: statusResult.previousSchool,
                    guardianName: statusResult.guardianName,
                    periodName: statusResult.periodName,
                    trackName: statusResult.trackName,
                    majorName: statusResult.majorName,
                    status: statusResult.status,
                    statusNote: statusResult.statusNote,
                    submittedAt: statusResult.submittedAt,
                    announcementDate: statusResult.announcementDate,
                  })
                }
              >
                <Printer className="size-4" aria-hidden="true" />
                Cetak Bukti / Hasil Seleksi
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
