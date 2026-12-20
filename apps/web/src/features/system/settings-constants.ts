import { MODULES } from '@/config/modules';

export const MODULE_LABEL_MAP: Record<string, string> = {
  system: 'Sistem',
  ...Object.fromEntries(MODULES.map((m) => [m.key, m.name])),
};

export const MODULE_ORDER = ['system', ...MODULES.map((m) => m.key)];

export const PERMISSION_RECOMMENDS: Record<string, string[]> = {
  'finance.invoice.create': [
    'finance.invoice.read',
    'finance.fee_type.read',
    'core.student.read',
    'core.classroom.read',
  ],
  'finance.payment.create': ['finance.payment.read', 'finance.invoice.read', 'core.student.read'],
  'finance.fee_type.manage': ['finance.fee_type.read', 'core.student.read', 'core.classroom.read'],
  'finance.invoice.void': ['finance.invoice.read'],
  'finance.payment.void': ['finance.payment.read'],
  'finance.payment.approve_void': ['finance.payment.read'],
  'finance.report.export': ['finance.report.read'],
  'core.student.create': ['core.student.read'],
  'core.student.update': ['core.student.read'],
  'core.classroom.manage': ['core.classroom.read'],
  'blog.post.write': ['blog.post.read'],
  'blog.post.publish': ['blog.post.read'],
  'blog.category.manage': ['blog.post.read'],
  'attendance.record.write': ['attendance.record.read'],
  'attendance.record.correct': ['attendance.record.read'],
  'attendance.report.export': ['attendance.report.read'],
};
