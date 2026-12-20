import { ExternalLink, FileText, Loader2 } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatBytesKb } from '@/lib/image-compress';
import { PPDB_DOC_TYPE_SHORT, type PpdbApplicantStatus } from '../types';
import type { PpdbApplicantsState } from './use-ppdb-applicants-state';

export function ReviewApplicantDialog({ applicants }: { applicants: PpdbApplicantsState }) {
  const {
    rNote,
    rScore,
    rStatus,
    reviewMut,
    reviewTarget,
    setRNote,
    setRScore,
    setRStatus,
    setReviewTarget,
    terms,
  } = applicants;

  return (
    <Dialog open={!!reviewTarget} onOpenChange={(o) => !o && setReviewTarget(null)}>
      <DialogContent className="max-h-[90vh] min-w-0 overflow-x-hidden overflow-y-auto sm:max-w-lg">
        <DialogHeader className="min-w-0 pr-8">
          <DialogTitle className="truncate">
            Verifikasi &amp; Seleksi — {reviewTarget?.fullName}
          </DialogTitle>
          <DialogDescription>
            No. Pendaftaran: {reviewTarget?.registrationNo} · {reviewTarget?.period.name}
          </DialogDescription>
        </DialogHeader>
        {reviewTarget && (
          <div className="flex min-w-0 flex-col gap-3">
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-md border bg-muted/20 p-3 text-xs">
              <div>
                <span className="text-muted-foreground">Jalur:</span>{' '}
                <span className="font-medium">{reviewTarget.track?.name ?? 'Umum'}</span>
              </div>
              {(terms.usesMajors || reviewTarget.major) && (
                <div>
                  <span className="text-muted-foreground">{terms.major}:</span>{' '}
                  <span className="font-medium">{reviewTarget.major?.name ?? '—'}</span>
                </div>
              )}
              <div>
                <span className="text-muted-foreground">Asal Sekolah:</span>{' '}
                <span className="font-medium">{reviewTarget.previousSchool ?? '—'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">NISN:</span>{' '}
                <span className="font-medium">{reviewTarget.nisn ?? '—'}</span>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground">Wali:</span>{' '}
                <span className="font-medium">
                  {reviewTarget.guardianName}
                  {reviewTarget.guardianPhone ? ` (${reviewTarget.guardianPhone})` : ''}
                </span>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5 overflow-hidden rounded-md border bg-muted/30 p-3">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Berkas Terunggah
              </span>
              {(reviewTarget.documents?.length ?? 0) === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Belum ada berkas yang diunggah pendaftar.
                </p>
              ) : (
                <div className="flex min-w-0 flex-col gap-1.5">
                  {reviewTarget.documents?.map((doc) => (
                    <a
                      key={doc.id}
                      href={`/api/ppdb/applicants/${reviewTarget.id}/documents/${doc.id}`}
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
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!reviewTarget) return;
            reviewMut.mutate({
              id: reviewTarget.id,
              status: rStatus,
              score: rScore ? Number(rScore) : undefined,
              statusNote: rNote.trim() || undefined,
            });
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Status Seleksi</Label>
              <Select
                value={rStatus}
                onValueChange={(v) => setRStatus(v as Exclude<PpdbApplicantStatus, 'ENROLLED'>)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SUBMITTED">Menunggu Verifikasi</SelectItem>
                  <SelectItem value="REVISION_NEEDED">Perlu Perbaikan</SelectItem>
                  <SelectItem value="VERIFIED">Terverifikasi</SelectItem>
                  <SelectItem value="ACCEPTED">Diterima</SelectItem>
                  <SelectItem value="WAITLIST">Cadangan</SelectItem>
                  <SelectItem value="REJECTED">Ditolak</SelectItem>
                  <SelectItem value="WITHDRAWN">Mengundurkan Diri</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="r-score">Nilai / Skor Seleksi</Label>
              <Input
                id="r-score"
                type="number"
                step="0.01"
                placeholder="Opsional"
                value={rScore}
                onChange={(e) => setRScore(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="r-note">Catatan Panitia (opsional)</Label>
            <Input
              id="r-note"
              value={rNote}
              onChange={(e) => setRNote(e.target.value)}
              placeholder="Misal: Berkas lengkap / harap lengkapi berkas"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setReviewTarget(null)}>
              Batal
            </Button>
            <Button type="submit" disabled={reviewMut.isPending}>
              {reviewMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Simpan Keputusan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
