import type { DispositionStatus, Priority, Security, TemplateAudience } from './types';

export const PRIORITY_LABEL: Record<Priority, string> = {
  NORMAL: 'Biasa',
  URGENT: 'Segera',
  VERY_URGENT: 'Sangat segera',
};

export const SECURITY_LABEL: Record<Security, string> = {
  PUBLIC: 'Biasa',
  LIMITED: 'Terbatas',
  CONFIDENTIAL: 'Rahasia',
};

export const DISPOSITION_LABEL: Record<DispositionStatus, string> = {
  PENDING: 'Belum dibaca',
  READ: 'Dibaca',
  DONE: 'Selesai',
};

export const toOptions = <K extends string>(labels: Record<K, string>) =>
  (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));

export const AUDIENCE_LABEL: Record<TemplateAudience, string> = {
  NONE: 'Umum',
  STUDENT: 'Siswa',
  TEACHER: 'Pegawai',
};
