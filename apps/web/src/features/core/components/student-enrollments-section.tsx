import { AlertCircle, ArrowRightLeft, KeyRound, Loader2, Trash2 } from 'lucide-react';
import { useConfirm } from '@/hooks/use-confirm';
import { toast } from 'sonner';
import { SearchableSelect } from '@/components/searchable-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ENROLLMENT_STATUS_LABELS, formatDateId } from '../types';
import type { StudentDetailState } from './use-student-detail-state';

export function StudentEnrollmentsSection({
  detail,
  canReadClassrooms,
  canUpdate,
}: {
  detail: StudentDetailState;
  canReadClassrooms: boolean;
  canUpdate: boolean;
}) {
  const confirm = useConfirm();
  const {
    classroomId,
    classroomsRes,
    enrollMutation,
    handleEnroll,
    portalCreds,
    portalMut,
    removeEnrollmentMut,
    setClassroomId,
    setShowEnrollForm,
    setStartDate,
    showEnrollForm,
    startDate,
    student,
  } = detail;
  if (!student) return null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold max-sm:basis-full sm:mr-auto">Penempatan kelas</h3>
        {canUpdate && canReadClassrooms && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              enrollMutation.reset();
              setShowEnrollForm((v) => !v);
            }}
          >
            <ArrowRightLeft className="size-4" aria-hidden="true" />
            {student.currentEnrollment ? 'Pindah kelas' : 'Tempatkan kelas'}
          </Button>
        )}
        {canUpdate && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={portalMut.isPending}
            onClick={() => portalMut.mutate(student.id)}
          >
            {portalMut.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound className="size-4" aria-hidden="true" />
            )}
            {student.hasPortalAccount ? 'Reset sandi portal' : 'Aktifkan portal'}
          </Button>
        )}
      </div>

      {portalCreds && portalCreds.studentId === student.id && (
        <Alert className="border-emerald-200 bg-emerald-50/70 text-emerald-950">
          <KeyRound className="size-4" aria-hidden="true" />
          <AlertDescription className="flex flex-col gap-1 text-xs">
            <span>Akun Portal Siswa aktif (wajib ganti sandi saat login pertama):</span>
            <span>
              Login NISN/NIS: <strong className="font-mono">{portalCreds.identifier}</strong> ·
              Sandi sementara:{' '}
              <strong className="font-mono select-all">{portalCreds.temporaryPassword}</strong>
            </span>
          </AlertDescription>
        </Alert>
      )}

      {showEnrollForm && (
        <form
          onSubmit={handleEnroll}
          className="flex flex-col gap-3 rounded-lg border bg-muted/20 p-3"
        >
          {enrollMutation.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{enrollMutation.error.message}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="enroll-classroom">Pilih kelas tujuan</Label>
            <SearchableSelect
              id="enroll-classroom"
              value={classroomId}
              onValueChange={setClassroomId}
              options={(classroomsRes?.data ?? []).map((c) => ({
                value: c.id,
                label: c.name,
                description: c.academicYear.name,
              }))}
              placeholder="Pilih kelas"
              searchPlaceholder="Cari kelas..."
              emptyMessage="Kelas tidak ditemukan."
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="enroll-date">Tanggal mulai</Label>
            <Input
              id="enroll-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowEnrollForm(false)}
            >
              Batal
            </Button>
            <Button type="submit" size="sm" disabled={!classroomId || enrollMutation.isPending}>
              {enrollMutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Simpan penempatan
            </Button>
          </div>
        </form>
      )}

      {student.enrollments.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada riwayat kelas.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {student.enrollments.map((enr) => (
            <li
              key={enr.id}
              className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
            >
              <div>
                <div className="font-medium">
                  {enr.classroom.name} · {enr.academicYear.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  Mulai {formatDateId(enr.startDate)}
                  {enr.endDate ? ` s.d. ${formatDateId(enr.endDate)}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={enr.status === 'ACTIVE' ? 'secondary' : 'outline'}>
                  {ENROLLMENT_STATUS_LABELS[enr.status]}
                </Badge>
                {canUpdate && enr.status === 'ACTIVE' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 text-destructive hover:text-destructive"
                    title="Batalkan penempatan kelas ini"
                    aria-label={`Batalkan penempatan ${enr.classroom.name}`}
                    disabled={removeEnrollmentMut.isPending}
                    onClick={async () => {
                      const ok = await confirm({
                        title: `Batalkan penempatan di kelas ${enr.classroom.name}?`,
                        description: `Tahun ajaran ${enr.academicYear.name}.`,
                        confirmLabel: 'Batalkan penempatan',
                        cancelLabel: 'Kembali',
                        destructive: true,
                      });
                      if (!ok) return;
                      removeEnrollmentMut.mutate(
                        { studentId: student.id, enrollmentId: enr.id },
                        {
                          onSuccess: () => toast.success('Penempatan kelas dibatalkan'),
                          onError: (err) => toast.error(err.message),
                        },
                      );
                    }}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
