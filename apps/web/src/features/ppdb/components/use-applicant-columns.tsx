import { CheckSquare, Eye, GraduationCap, Printer } from 'lucide-react';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { useMemo } from 'react';
import { type DataTableColumn } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { useInstitutionTerms } from '@/features/auth/use-institution-terms';
import { formatDateTimeWib } from '@/features/core/types';
import { printPpdbCard } from '../print-ppdb-card';
import { PPDB_APPLICANT_STATUS_LABELS, type PpdbApplicantItem } from '../types';

export function useApplicantColumns({
  canEnroll,
  canVerify,
  openReview,
  schoolName,
  schoolTz,
  setDetailTarget,
  setEClassroomId,
  setENis,
  setEnrollTarget,
}: {
  canEnroll: boolean;
  canVerify: boolean;
  openReview: (a: PpdbApplicantItem) => void;
  schoolName: string;
  schoolTz: string | undefined;
  setDetailTarget: React.Dispatch<React.SetStateAction<PpdbApplicantItem | null>>;
  setEClassroomId: React.Dispatch<React.SetStateAction<string>>;
  setENis: React.Dispatch<React.SetStateAction<string>>;
  setEnrollTarget: React.Dispatch<React.SetStateAction<PpdbApplicantItem | null>>;
}) {
  const terms = useInstitutionTerms();

  const columns = useMemo<DataTableColumn<PpdbApplicantItem>[]>(
    () => [
      {
        id: 'registrationNo',
        header: 'No. Daftar',
        className: 'font-mono text-xs whitespace-nowrap',
        hideable: false,
        cell: (a) => (
          <div>
            <div className="font-semibold">{a.registrationNo}</div>
            <div className="text-2xs text-muted-foreground">PIN: {a.accessCode}</div>
          </div>
        ),
      },
      {
        id: 'fullName',
        mobile: 'title',
        header: 'Calon Siswa',
        hideable: false,
        cell: (a) => (
          <div>
            <div className="font-medium">{a.fullName}</div>
            <div className="text-xs text-muted-foreground">
              {a.previousSchool ?? 'Asal sekolah —'}
              {a.nisn ? ` · NISN ${a.nisn}` : ''}
            </div>
          </div>
        ),
      },
      {
        id: 'period',
        header: 'Gelombang & Jalur',
        className: 'min-w-44 whitespace-normal',
        cell: (a) => (
          <div>
            <div className="text-sm">{a.period.name}</div>
            <div className="text-xs text-muted-foreground">
              {a.track?.name ?? 'Umum'}
              {a.major ? ` · ${a.major.code}` : ''}
            </div>
          </div>
        ),
      },
      {
        id: 'guardian',
        header: 'Orang Tua / Wali',
        defaultHidden: true,
        cell: (a) => (
          <div>
            <div className="text-sm">{a.guardianName}</div>
            {a.guardianPhone && (
              <div className="text-xs text-muted-foreground">{a.guardianPhone}</div>
            )}
          </div>
        ),
      },
      {
        id: 'submittedAt',
        header: 'Waktu Daftar',
        className: 'whitespace-nowrap text-xs text-muted-foreground',
        cell: (a) => formatDateTimeWib(a.submittedAt, schoolTz),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (a) => (
          <div className="flex flex-col gap-1">
            <Badge
              variant={
                a.status === 'ACCEPTED' || a.status === 'ENROLLED'
                  ? 'default'
                  : a.status === 'REJECTED'
                    ? 'destructive'
                    : 'secondary'
              }
            >
              {PPDB_APPLICANT_STATUS_LABELS[a.status]}
            </Badge>
            {a.convertedStudent && (
              <span className="text-2xs text-muted-foreground">NIS: {a.convertedStudent.nis}</span>
            )}
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (a) => (
          <RowActions
            label={a.fullName}
            items={[
              {
                label: 'Cetak kartu SPMB',
                icon: Printer,
                onSelect: () =>
                  printPpdbCard({
                    majorLabel: terms.major,
                    schoolName,
                    registrationNo: a.registrationNo,
                    accessCode: a.accessCode,
                    fullName: a.fullName,
                    nisn: a.nisn,
                    gender: a.gender,
                    previousSchool: a.previousSchool,
                    guardianName: a.guardianName,
                    periodName: a.period.name,
                    trackName: a.track?.name,
                    majorName: a.major?.name,
                    status: a.status,
                    statusNote: a.statusNote,
                    submittedAt: a.submittedAt,
                  }),
              },
              {
                label: 'Seleksi',
                icon: CheckSquare,
                hidden: !canVerify || a.status === 'ENROLLED',
                onSelect: () => openReview(a),
              },
              {
                label: 'Daftarkan jadi siswa',
                icon: GraduationCap,
                hidden: !canEnroll || a.status !== 'ACCEPTED',
                onSelect: () => {
                  setEnrollTarget(a);
                  setENis('');
                  setEClassroomId('NONE');
                },
              },
            ]}
          >
            <RowActionButton icon={Eye} onClick={() => setDetailTarget(a)}>
              Detail
            </RowActionButton>
          </RowActions>
        ),
      },
    ],
    [
      canEnroll,
      canVerify,
      openReview,
      schoolName,
      schoolTz,
      setDetailTarget,
      setEClassroomId,
      setENis,
      setEnrollTarget,
      terms.major,
    ],
  );

  return columns;
}
