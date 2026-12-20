import { AlertCircle, Pencil } from 'lucide-react';

import { StudentAttendanceTab } from '@/features/attendance/components/student-attendance-tab';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import {
  formatDateId,
  GENDER_LABELS,
  STUDENT_STATUS_LABELS,
  type StudentDetail,
  type StudentStatus,
} from '../types';
import { StudentDapodikSection } from './student-dapodik-section';
import { StudentEnrollmentsSection } from './student-enrollments-section';
import { StudentFinanceTab } from './student-finance-tab';
import { StudentGuardiansSection } from './student-guardians-section';
import { useStudentDetailState } from './use-student-detail-state';

function statusBadgeVariant(status: StudentStatus): 'secondary' | 'outline' | 'destructive' {
  if (status === 'ACTIVE') return 'secondary';
  if (status === 'DROPPED') return 'destructive';
  return 'outline';
}

type StudentDetailSheetProps = {
  studentId: string | null;
  onClose: () => void;
  onEdit: (student: StudentDetail) => void;
  canUpdate: boolean;
  canReadClassrooms: boolean;
};

export function StudentDetailSheet({
  studentId,
  onClose,
  onEdit,
  canUpdate,
  canReadClassrooms,
}: StudentDetailSheetProps) {
  const detail = useStudentDetailState({ studentId, canReadClassrooms, onClose });
  const {
    student,
    isLoading,
    error,
    activeTab,
    setActiveTab,
    showFinanceTab,
    showAttendanceTab,
    handleOpenChange,
  } = detail;

  const profileContent = student && (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <Badge variant={statusBadgeVariant(student.status)}>
          {STUDENT_STATUS_LABELS[student.status]}
        </Badge>
        {canUpdate && (
          <Button type="button" variant="outline" size="sm" onClick={() => onEdit(student)}>
            <Pencil className="size-4" aria-hidden="true" />
            Ubah profil
          </Button>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
        <div>
          <dt className="text-muted-foreground">NIS</dt>
          <dd className="font-medium">{student.nis}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">NISN</dt>
          <dd className="font-medium">{student.nisn ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Jenis kelamin</dt>
          <dd className="font-medium">{GENDER_LABELS[student.gender]}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Tanggal lahir</dt>
          <dd className="font-medium">{formatDateId(student.birthDate)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted-foreground">Kelas aktif</dt>
          <dd className="font-medium">
            {student.currentEnrollment
              ? `${student.currentEnrollment.classroom.name} (${student.currentEnrollment.academicYear.name})`
              : 'Belum ditempatkan'}
          </dd>
        </div>
      </dl>

      <Separator />

      <StudentDapodikSection studentId={student.id} canUpdate={canUpdate} />

      <Separator />

      <StudentEnrollmentsSection
        detail={detail}
        canReadClassrooms={canReadClassrooms}
        canUpdate={canUpdate}
      />

      <Separator />

      <StudentGuardiansSection detail={detail} canUpdate={canUpdate} />
    </div>
  );

  const financeContent = <StudentFinanceTab detail={detail} onClose={onClose} />;

  return (
    <Dialog open={!!studentId} onOpenChange={handleOpenChange}>
      <DialogContent className="flex h-[min(680px,85dvh)] flex-col gap-4 overflow-hidden sm:max-w-2xl">
        <DialogHeader className="shrink-0">
          <DialogTitle>{student ? student.name : 'Detail siswa'}</DialogTitle>
          <DialogDescription>
            {student
              ? `NIS ${student.nis}${student.nisn ? ` · NISN ${student.nisn}` : ''}`
              : 'Memuat data siswa…'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4">
          {isLoading && (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}

          {student &&
            (showFinanceTab || showAttendanceTab ? (
              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as 'profile' | 'finance' | 'attendance')}
                className="flex min-h-0 flex-1 flex-col gap-4"
              >
                <TabsList
                  className={`grid w-full shrink-0 ${showFinanceTab && showAttendanceTab ? 'grid-cols-3' : 'grid-cols-2'}`}
                >
                  <TabsTrigger value="profile">Profil &amp; Kelas</TabsTrigger>
                  {showFinanceTab && <TabsTrigger value="finance">Riwayat Keuangan</TabsTrigger>}
                  {showAttendanceTab && <TabsTrigger value="attendance">Kehadiran</TabsTrigger>}
                </TabsList>
                <TabsContent value="profile" className="mt-0 min-h-0 flex-1 overflow-y-auto pr-1">
                  {profileContent}
                </TabsContent>
                {showFinanceTab && (
                  <TabsContent value="finance" className="mt-0 min-h-0 flex-1 overflow-y-auto pr-1">
                    {financeContent}
                  </TabsContent>
                )}
                {showAttendanceTab && (
                  <TabsContent
                    value="attendance"
                    className="mt-0 min-h-0 flex-1 overflow-y-auto pr-1"
                  >
                    {activeTab === 'attendance' && <StudentAttendanceTab studentId={student.id} />}
                  </TabsContent>
                )}
              </Tabs>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">{profileContent}</div>
            ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
