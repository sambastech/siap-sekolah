import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSiteSlug } from '@/features/blog/use-site-slug';
import { api, apiUpload } from '@/lib/api';
import { getInstitutionTerms } from '@/lib/institution';
import { preparePpdbDocumentFile } from '@/lib/image-compress';
import { usePageSeo } from '@/lib/seo';
import {
  MAX_PPDB_DOCS,
  type ApplyResult,
  type PpdbDocType,
  type StatusResult,
  type PublicPpdbInfo,
} from '../types';

export function usePublicPpdbState() {
  const schoolSlug = useSiteSlug();
  const { data, isLoading, error } = useQuery({
    queryKey: ['public', 'ppdb', schoolSlug],
    queryFn: () => api.get<PublicPpdbInfo>(`/public/ppdb/${schoolSlug}`),
    enabled: !!schoolSlug,
  });
  const terms = getInstitutionTerms(data?.school.institutionType);
  usePageSeo({
    title: data ? `SPMB Online — ${data.school.name}` : 'SPMB Online',
    description: data
      ? `Portal pendaftaran murid baru (SPMB) online dan cek status seleksi ${data.school.name}.`
      : undefined,
    imageUrl: data?.school.logoUrl,
    siteName: data?.school.name,
    themeColor: data?.school.primaryColor,
  });
  const [periodId, setPeriodId] = useState('');
  const [trackId, setTrackId] = useState('NONE');
  const [majorId, setMajorId] = useState('NONE');
  const [fullName, setFullName] = useState('');
  const [nisn, setNisn] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [birthPlace, setBirthPlace] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [previousSchool, setPreviousSchool] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [pendingDocs, setPendingDocs] = useState<{ docType: PpdbDocType; file: File }[]>([]);
  const [docError, setDocError] = useState<string | null>(null);
  const [compressingDoc, setCompressingDoc] = useState(false);
  const [applyResult, setApplyResult] = useState<ApplyResult | null>(null);
  const [regNo, setRegNo] = useState('');
  const [pin, setPin] = useState('');
  const [statusResult, setStatusResult] = useState<StatusResult | null>(null);
  const handlePickDoc = async (docType: PpdbDocType, file: File | undefined) => {
    if (!file) return;
    setDocError(null);
    setCompressingDoc(true);
    try {
      const prepared = await preparePpdbDocumentFile(file);
      setPendingDocs((prev) => {
        if (docType !== 'PIAGAM' && docType !== 'LAINNYA') {
          return [...prev.filter((d) => d.docType !== docType), { docType, file: prepared }];
        }
        if (prev.length >= MAX_PPDB_DOCS) {
          throw new Error(`Maksimal ${MAX_PPDB_DOCS} berkas per pendaftaran`);
        }
        return [...prev, { docType, file: prepared }];
      });
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Gagal memproses berkas');
    } finally {
      setCompressingDoc(false);
    }
  };
  const applyMut = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const created = await api.post<ApplyResult>(`/public/ppdb/${schoolSlug}/apply`, payload);
      for (const item of pendingDocs) {
        const form = new FormData();
        form.append('accessCode', created.accessCode);
        form.append('docType', item.docType);
        form.append('file', item.file);
        await apiUpload(
          `/public/ppdb/${schoolSlug}/applicants/${created.registrationNo}/documents`,
          form,
        );
      }
      return created;
    },
    onSuccess: (res) => {
      setPendingDocs([]);
      setApplyResult(res);
    },
  });
  const statusMut = useMutation({
    mutationFn: (payload: { registrationNo: string; accessCode: string }) =>
      api.post<StatusResult>(`/public/ppdb/${schoolSlug}/status`, payload),
    onSuccess: (res) => {
      setStatusResult(res);
    },
  });

  return {
    schoolSlug,
    data,
    isLoading,
    error,
    terms,
    periodId,
    setPeriodId,
    trackId,
    setTrackId,
    majorId,
    setMajorId,
    fullName,
    setFullName,
    nisn,
    setNisn,
    gender,
    setGender,
    birthPlace,
    setBirthPlace,
    birthDate,
    setBirthDate,
    previousSchool,
    setPreviousSchool,
    phone,
    setPhone,
    address,
    setAddress,
    guardianName,
    setGuardianName,
    guardianPhone,
    setGuardianPhone,
    pendingDocs,
    setPendingDocs,
    docError,
    setDocError,
    compressingDoc,
    setCompressingDoc,
    applyResult,
    setApplyResult,
    regNo,
    setRegNo,
    pin,
    setPin,
    statusResult,
    setStatusResult,
    handlePickDoc,
    applyMut,
    statusMut,
  };
}

export type PublicPpdbState = ReturnType<typeof usePublicPpdbState>;
