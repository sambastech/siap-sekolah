import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { useMe } from '@/features/auth/use-me';
import { useInvoices, usePayments } from '@/features/finance/hooks';
import { provisionStudentPortalAccount } from '../api';
import {
  useClassrooms,
  useEnrollStudent,
  useGuardians,
  useLinkStudentGuardian,
  useRemoveStudentEnrollment,
  useStudent,
  useUnlinkStudentGuardian,
} from '../hooks';
import { todayYmd, type GuardianRelation } from '../types';

export function useStudentDetailState({
  studentId,
  canReadClassrooms,
  onClose,
}: {
  studentId: string | null;
  canReadClassrooms: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data: student, isLoading, error } = useStudent(studentId);
  const removeEnrollmentMut = useRemoveStudentEnrollment();
  const [portalCreds, setPortalCreds] = useState<{
    studentId: string;
    identifier: string;
    temporaryPassword: string;
  } | null>(null);
  const portalMut = useMutation({
    mutationFn: (id: string) => provisionStudentPortalAccount(id),
    onSuccess: (res, id) => {
      setPortalCreds({ studentId: id, ...res });
      void qc.invalidateQueries({ queryKey: ['core', 'students'] });
      toast.success('Akun portal siswa siap digunakan');
    },
    onError: (err) => toast.error(err.message),
  });
  const [activeTab, setActiveTab] = useState<'profile' | 'finance' | 'attendance'>('profile');
  const [financeView, setFinanceView] = useState<'ledger' | 'invoices' | 'payments'>('ledger');
  const [showEnrollForm, setShowEnrollForm] = useState(false);
  const [classroomId, setClassroomId] = useState('');
  const [startDate, setStartDate] = useState(todayYmd());
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [guardianId, setGuardianId] = useState('');
  const [relation, setRelation] = useState<GuardianRelation>('FATHER');
  const hasFinanceModule = !!me?.modules.some((m) => m.key === 'finance');
  const canReadInvoices = hasFinanceModule && !!me?.permissions.includes('finance.invoice.read');
  const canReadPayments = hasFinanceModule && !!me?.permissions.includes('finance.payment.read');
  const showFinanceTab = canReadInvoices || canReadPayments;
  const showAttendanceTab =
    !!me?.modules.some((m) => m.key === 'attendance') &&
    !!me?.permissions.includes('attendance.report.read');
  const { data: classroomsRes } = useClassrooms(
    { page: 1, pageSize: 100 },
    !!studentId && showEnrollForm && canReadClassrooms,
  );
  const { data: guardiansRes } = useGuardians(
    { page: 1, pageSize: 100 },
    !!studentId && showLinkForm,
  );
  const {
    data: invoicesRes,
    isLoading: invoicesLoading,
    error: invoicesError,
  } = useInvoices(
    { studentId: studentId ?? undefined, page: 1, pageSize: 50 },
    !!studentId && canReadInvoices && activeTab === 'finance',
  );
  const {
    data: paymentsRes,
    isLoading: paymentsLoading,
    error: paymentsError,
  } = usePayments(
    { studentId: studentId ?? undefined, page: 1, pageSize: 50 },
    !!studentId && canReadPayments && activeTab === 'finance',
  );
  const enrollMutation = useEnrollStudent();
  const linkMutation = useLinkStudentGuardian();
  const unlinkMutation = useUnlinkStudentGuardian();
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setActiveTab('profile');
      setShowEnrollForm(false);
      setShowLinkForm(false);
      setClassroomId('');
      setGuardianId('');
      onClose();
    }
  };
  const handleEnroll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !classroomId) return;
    enrollMutation.mutate(
      { studentId: student.id, classroomId, startDate: startDate || todayYmd() },
      {
        onSuccess: () => {
          toast.success('Penempatan kelas berhasil diperbarui');
          setShowEnrollForm(false);
          setClassroomId('');
        },
      },
    );
  };
  const handleLinkGuardian = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !guardianId) return;
    linkMutation.mutate(
      { studentId: student.id, guardianId, relation },
      {
        onSuccess: () => {
          toast.success('Wali murid berhasil ditautkan');
          setShowLinkForm(false);
          setGuardianId('');
        },
      },
    );
  };
  const handleUnlinkGuardian = (gId: string, gName: string) => {
    if (!student) return;
    unlinkMutation.mutate(
      { studentId: student.id, guardianId: gId },
      {
        onSuccess: () => {
          toast.success(`Tautan wali ${gName} dilepas`);
        },
      },
    );
  };
  const linkedIds = new Set((student?.guardians ?? []).map((g) => g.id));
  const availableGuardians = (guardiansRes?.data ?? []).filter((g) => !linkedIds.has(g.id));
  const activeInvoices = (invoicesRes?.data ?? []).filter((inv) => inv.status !== 'VOID');
  const totalBilled = activeInvoices.reduce((acc, inv) => acc + Number(inv.total), 0);
  const totalPaid = activeInvoices.reduce((acc, inv) => acc + Number(inv.paidAmount), 0);
  const totalRemaining = activeInvoices.reduce((acc, inv) => acc + Number(inv.remaining), 0);

  return {
    qc,
    me,
    student,
    isLoading,
    error,
    removeEnrollmentMut,
    portalCreds,
    setPortalCreds,
    portalMut,
    activeTab,
    setActiveTab,
    financeView,
    setFinanceView,
    showEnrollForm,
    setShowEnrollForm,
    classroomId,
    setClassroomId,
    startDate,
    setStartDate,
    showLinkForm,
    setShowLinkForm,
    guardianId,
    setGuardianId,
    relation,
    setRelation,
    hasFinanceModule,
    canReadInvoices,
    canReadPayments,
    showFinanceTab,
    showAttendanceTab,
    classroomsRes,
    guardiansRes,
    invoicesRes,
    invoicesLoading,
    invoicesError,
    paymentsRes,
    paymentsLoading,
    paymentsError,
    enrollMutation,
    linkMutation,
    unlinkMutation,
    handleOpenChange,
    handleEnroll,
    handleLinkGuardian,
    handleUnlinkGuardian,
    linkedIds,
    availableGuardians,
    activeInvoices,
    totalBilled,
    totalPaid,
    totalRemaining,
  };
}

export type StudentDetailState = ReturnType<typeof useStudentDetailState>;
