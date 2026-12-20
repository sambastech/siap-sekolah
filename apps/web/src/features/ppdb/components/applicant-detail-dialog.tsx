import { CheckSquare, ExternalLink, FileText, GraduationCap, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDateId, GENDER_LABELS } from '@/features/core/types';
import { formatBytesKb } from '@/lib/image-compress';
import { printPpdbCard } from '../print-ppdb-card';
import { ageOn, PPDB_APPLICANT_STATUS_LABELS, PPDB_DOC_TYPE_SHORT } from '../types';
import type { PpdbApplicantsState } from './use-ppdb-applicants-state';

export function ApplicantDetailDialog({ applicants }: { applicants: PpdbApplicantsState }) {
  const {
    canEnroll,
    canVerify,
    detailTarget,
    openReview,
    schoolName,
    setDetailTarget,
    setEClassroomId,
    setENis,
    setEnrollTarget,
    terms,
  } = applicants;

  return (
    <Dialog open={!!detailTarget} onOpenChange={(o) => !o && setDetailTarget(null)}>
      <DialogContent className="max-h-[90vh] min-w-0 overflow-x-hidden overflow-y-auto sm:max-w-xl">
        <DialogHeader className="min-w-0 pr-8">
          <DialogTitle className="truncate">{detailTarget?.fullName}</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-2">
            <span>
              No. Pendaftaran: {detailTarget?.registrationNo} · PIN: {detailTarget?.accessCode}
            </span>
            {detailTarget && (
              <Badge
                variant={
                  detailTarget.status === 'ACCEPTED' || detailTarget.status === 'ENROLLED'
                    ? 'default'
                    : detailTarget.status === 'REJECTED'
                      ? 'destructive'
                      : 'secondary'
                }
              >
                {PPDB_APPLICANT_STATUS_LABELS[detailTarget.status]}
              </Badge>
            )}
          </DialogDescription>
        </DialogHeader>
        {detailTarget && (
          <div className="flex min-w-0 flex-col gap-4 text-sm">
            <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-3.5 sm:grid-cols-2">
              <div>
                <div className="text-xs text-muted-foreground">Gelombang &amp; Jalur</div>
                <div className="font-medium">
                  {detailTarget.period.name} · {detailTarget.track?.name ?? 'Umum'}
                </div>
              </div>
              {(terms.usesMajors || detailTarget.major) && (
                <div>
                  <div className="text-xs text-muted-foreground">Pilihan {terms.major}</div>
                  <div className="font-medium">{detailTarget.major?.name ?? '—'}</div>
                </div>
              )}
              <div>
                <div className="text-xs text-muted-foreground">Jenis Kelamin</div>
                <div className="font-medium">{GENDER_LABELS[detailTarget.gender]}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">NISN</div>
                <div className="font-medium">{detailTarget.nisn ?? '—'}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Tempat, Tanggal Lahir</div>
                <div className="font-medium">
                  {detailTarget.birthPlace ?? '—'}
                  {detailTarget.birthDate ? `, ${formatDateId(detailTarget.birthDate)}` : ''}
                </div>
                {detailTarget.birthDate && ageOn(detailTarget.birthDate) && (
                  <div className="text-xs text-muted-foreground">
                    Usia {ageOn(detailTarget.birthDate)}
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Asal Sekolah</div>
                <div className="font-medium">{detailTarget.previousSchool ?? '—'}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">No. HP Siswa</div>
                <div className="font-medium">{detailTarget.phone ?? '—'}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Wali / Orang Tua</div>
                <div className="font-medium">
                  {detailTarget.guardianName}
                  {detailTarget.guardianPhone ? ` (${detailTarget.guardianPhone})` : ''}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-muted-foreground">Alamat</div>
                <div className="font-medium">{detailTarget.address ?? '—'}</div>
              </div>
              {(detailTarget.score || detailTarget.statusNote) && (
                <div className="sm:col-span-2 border-t pt-2">
                  <div className="text-xs text-muted-foreground">Hasil Seleksi &amp; Catatan</div>
                  <div className="font-medium">
                    {detailTarget.score ? `Nilai: ${detailTarget.score}` : ''}
                    {detailTarget.score && detailTarget.statusNote ? ' · ' : ''}
                    {detailTarget.statusNote ?? ''}
                  </div>
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-1.5 overflow-hidden rounded-lg border bg-muted/30 p-3.5">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Berkas Terunggah
              </span>
              {(detailTarget.documents?.length ?? 0) === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Belum ada berkas yang diunggah pendaftar.
                </p>
              ) : (
                <div className="flex min-w-0 flex-col gap-1.5">
                  {detailTarget.documents?.map((doc) => (
                    <a
                      key={doc.id}
                      href={`/api/ppdb/applicants/${detailTarget.id}/documents/${doc.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded border bg-background px-2.5 py-1.5 text-xs hover:bg-muted/40"
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
                        <FileText className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <Badge variant="outline" className="shrink-0 text-2xs">
                          {PPDB_DOC_TYPE_SHORT[doc.docType] ?? doc.docType}
                        </Badge>
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {doc.originalName}
                        </span>
                        <span className="shrink-0 text-muted-foreground">
                          ({formatBytesKb(doc.size)})
                        </span>
                      </span>
                      <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        <DialogFooter className="flex-wrap gap-2">
          {detailTarget && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                printPpdbCard({
                  majorLabel: terms.major,
                  schoolName,
                  registrationNo: detailTarget.registrationNo,
                  accessCode: detailTarget.accessCode,
                  fullName: detailTarget.fullName,
                  nisn: detailTarget.nisn,
                  gender: detailTarget.gender,
                  previousSchool: detailTarget.previousSchool,
                  guardianName: detailTarget.guardianName,
                  periodName: detailTarget.period.name,
                  trackName: detailTarget.track?.name,
                  majorName: detailTarget.major?.name,
                  status: detailTarget.status,
                  statusNote: detailTarget.statusNote,
                  submittedAt: detailTarget.submittedAt,
                })
              }
            >
              <Printer className="size-4" aria-hidden="true" />
              Cetak Kartu
            </Button>
          )}
          {canVerify && detailTarget && detailTarget.status !== 'ENROLLED' && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const target = detailTarget;
                setDetailTarget(null);
                openReview(target);
              }}
            >
              <CheckSquare className="size-4" aria-hidden="true" />
              Seleksi
            </Button>
          )}
          {canEnroll && detailTarget && detailTarget.status === 'ACCEPTED' && (
            <Button
              type="button"
              onClick={() => {
                const target = detailTarget;
                setDetailTarget(null);
                setEnrollTarget(target);
                setENis('');
                setEClassroomId('NONE');
              }}
            >
              <GraduationCap className="size-4" aria-hidden="true" />
              Daftarkan Siswa
            </Button>
          )}
          <Button type="button" onClick={() => setDetailTarget(null)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
