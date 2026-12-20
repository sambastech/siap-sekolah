import { ApiError } from '@/lib/api';
import type { InstitutionType } from '@/lib/institution';

import type { BillingCycle, PublicSaasPlan } from './landing-content';

export interface SignupFormState {
  website: string;
  schoolName: string;
  institutionType: InstitutionType;
  npsn: string;
  desiredSlug: string;
  desiredCustomDomain: string;
  city: string;
  picName: string;
  picEmail: string;
  picPhone: string;
}

export interface SignupPayload {
  website?: string;
  schoolName: string;
  institutionType: InstitutionType;
  npsn: string | null;
  desiredSlug: string;
  desiredCustomDomain: string | null;
  needDomainAssistance: boolean;
  city: string | null;
  picName: string;
  picEmail: string;
  picPhone: string;
  planId: string | null;
  billingCycle: BillingCycle;
  notes: string | null;
}

export interface SignupResponse {
  id: string;
  status: 'PENDING';
  schoolName: string;
  desiredSlug: string;
  createdAt: string;
  message: string;
}

export type FieldErrors = Partial<Record<keyof SignupFormState, string>>;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{8,25}$/;
const DOMAIN_CLEAN_PATTERN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

export const INITIAL_SIGNUP_FORM: SignupFormState = {
  website: '',
  schoolName: '',
  institutionType: 'sma',
  npsn: '',
  desiredSlug: '',
  desiredCustomDomain: '',
  city: '',
  picName: '',
  picEmail: '',
  picPhone: '',
};

export function normalizeDomainInput(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/\.$/, '');
}

export function validateSignupForm(form: SignupFormState): FieldErrors {
  const errors: FieldErrors = {};

  if (!form.schoolName.trim()) {
    errors.schoolName = 'Nama sekolah wajib diisi.';
  }
  const cleanNpsn = form.npsn.trim();
  if (cleanNpsn && !/^\d{8}$/.test(cleanNpsn)) {
    errors.npsn = 'NPSN harus terdiri dari 8 digit angka.';
  }
  const cleanSlug = form.desiredSlug.trim().toLowerCase();
  if (cleanSlug.length < 3) {
    errors.desiredSlug = 'Subdomain minimal 3 karakter.';
  } else if (!SLUG_PATTERN.test(cleanSlug)) {
    errors.desiredSlug = 'Subdomain hanya boleh huruf kecil, angka, dan tanda hubung (-).';
  }
  const cleanDomain = normalizeDomainInput(form.desiredCustomDomain);
  if (cleanDomain && !DOMAIN_CLEAN_PATTERN.test(cleanDomain)) {
    errors.desiredCustomDomain = 'Format domain tidak valid, contoh: sman1sambas.sch.id.';
  }
  if (!form.picName.trim()) {
    errors.picName = 'Nama lengkap PIC wajib diisi.';
  }
  const cleanEmail = form.picEmail.trim().toLowerCase();
  if (!cleanEmail || !EMAIL_PATTERN.test(cleanEmail)) {
    errors.picEmail = 'Masukkan alamat email PIC yang valid.';
  }
  const cleanPhone = form.picPhone.trim();
  if (!cleanPhone) {
    errors.picPhone = 'Nomor WhatsApp PIC wajib diisi.';
  } else if (!PHONE_PATTERN.test(cleanPhone)) {
    errors.picPhone = 'Nomor WhatsApp harus 8 hingga 25 karakter angka, contoh: 081234567890.';
  }

  return errors;
}

export function buildSignupPayload(
  form: SignupFormState,
  selectedPlan: PublicSaasPlan | null,
  billingCycle: BillingCycle,
  needDomainAssistance: boolean,
): SignupPayload {
  const cleanDomain = normalizeDomainInput(form.desiredCustomDomain);
  const hasUuidPlan = selectedPlan !== null && UUID_PATTERN.test(selectedPlan.id);

  return {
    ...(form.website ? { website: form.website } : {}),
    schoolName: form.schoolName.trim(),
    institutionType: form.institutionType,
    npsn: form.npsn.trim() || null,
    desiredSlug: form.desiredSlug.trim().toLowerCase(),
    desiredCustomDomain: cleanDomain || null,
    needDomainAssistance,
    city: form.city.trim() || null,
    picName: form.picName.trim(),
    picEmail: form.picEmail.trim().toLowerCase(),
    picPhone: form.picPhone.trim(),
    planId: hasUuidPlan ? selectedPlan.id : null,
    billingCycle,
    notes: !hasUuidPlan && selectedPlan ? `Paket pilihan: ${selectedPlan.name}` : null,
  };
}

export function mapSignupApiError(err: unknown): {
  fieldErrors: FieldErrors;
  formError: string;
} {
  if (!(err instanceof ApiError)) {
    return {
      fieldErrors: {},
      formError: 'Gagal mengirim pendaftaran. Periksa koneksi internet Anda lalu coba lagi.',
    };
  }
  if (err.status === 429) {
    return {
      fieldErrors: {},
      formError:
        'Terlalu banyak percobaan pendaftaran dari jaringan ini. Silakan tunggu beberapa menit sebelum mencoba lagi.',
    };
  }

  const fieldErrors: FieldErrors = {};
  if (err.code === 'SLUG_TAKEN' || err.code === 'SLUG_RESERVED') {
    fieldErrors.desiredSlug = err.message;
  } else if (err.code === 'NPSN_TAKEN') {
    fieldErrors.npsn = err.message;
  }
  if (err.details) {
    for (const detail of err.details) {
      const key = detail.field as keyof SignupFormState;
      if (key in INITIAL_SIGNUP_FORM && detail.messages.length > 0) {
        fieldErrors[key] = detail.messages[0];
      }
    }
  }
  if (Object.keys(fieldErrors).length > 0) {
    return {
      fieldErrors,
      formError: 'Mohon periksa kembali kolom yang ditandai merah di bawah ini.',
    };
  }
  return { fieldErrors: {}, formError: err.message };
}
