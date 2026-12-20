import type { PrismaClient } from '../../../generated/prisma/client.js';
import { MODULES } from '../../access/permissions/permissions.js';

const ALL_MODULE_KEYS = MODULES.map((m) => m.key);

export const DEFAULT_PLANS = [
  {
    code: 'starter',
    name: 'Starter',
    description:
      'Cocok untuk SD, MI, atau sekolah kecil yang mulai mendigitalisasi data siswa, absensi, dan rapor.',
    monthlyPrice: 250000,
    yearlyPrice: 2500000,
    maxStudents: 300,
    includedModules: ['core', 'attendance', 'academic', 'blog', 'guestbook'],
    allowCustomDomain: false,
    trialDays: 14,
    isPublic: true,
    sortOrder: 1,
  },
  {
    code: 'pro',
    name: 'Profesional',
    description:
      'Paket lengkap untuk SMP, SMA, SMK, dan Madrasah dengan keuangan SPP, CBT ujian online, SPMB, dan domain .sch.id.',
    monthlyPrice: 550000,
    yearlyPrice: 5500000,
    maxStudents: 1000,
    includedModules: [
      'core',
      'finance',
      'savings',
      'attendance',
      'academic',
      'cbt',
      'ppdb',
      'blog',
      'hris',
      'letters',
      'discipline',
      'library',
      'guestbook',
    ],
    allowCustomDomain: true,
    trialDays: 14,
    isPublic: true,
    sortOrder: 2,
  },
  {
    code: 'enterprise',
    name: 'Enterprise & Yayasan',
    description:
      'Seluruh 18 modul operasional tanpa batas siswa, dukungan domain resmi .sch.id, dan prioritas pendampingan migrasi.',
    monthlyPrice: 950000,
    yearlyPrice: 9500000,
    maxStudents: null,
    includedModules: ALL_MODULE_KEYS,
    allowCustomDomain: true,
    trialDays: 30,
    isPublic: true,
    sortOrder: 3,
  },
] as const;

export const DEFAULT_WA_TEMPLATES = [
  {
    key: 'signup_approved',
    name: 'Persetujuan Pendaftaran & Kredensial Awal',
    variables: ['school_name', 'pic_name', 'login_url', 'admin_email', 'temp_password', 'trial_ends_at'],
    bodyTemplate:
      'Halo {{pic_name}}, pendaftaran *{{school_name}}* di SIAP Sekolah telah disetujui!\n\nAkses Portal: {{login_url}}\nEmail Admin: {{admin_email}}\nSandi Sementara: {{temp_password}}\nMasa Trial s.d.: {{trial_ends_at}}\n\nSilakan login dan segera ganti kata sandi Anda.',
  },
  {
    key: 'invoice_created',
    name: 'Tagihan Langganan Baru',
    variables: ['school_name', 'pic_name', 'invoice_number', 'total', 'due_date', 'bank_info'],
    bodyTemplate:
      'Halo {{pic_name}}, tagihan langganan SIAP Sekolah untuk *{{school_name}}* telah terbit.\n\nNo. Invoice: {{invoice_number}}\nTotal Tagihan: {{total}}\nJatuh Tempo: {{due_date}}\n\nPembayaran transfer:\n{{bank_info}}',
  },
  {
    key: 'billing_remind_h7',
    name: 'Pengingat Jatuh Tempo H-7',
    variables: ['school_name', 'pic_name', 'invoice_number', 'total', 'due_date'],
    bodyTemplate:
      'Pengingat H-7: Langganan SIAP Sekolah *{{school_name}}* (Invoice {{invoice_number}}, total {{total}}) jatuh tempo pada {{due_date}}. Mohon selesaikan pembayaran agar layanan tetap berjalan lancar.',
  },
  {
    key: 'billing_remind_h3',
    name: 'Pengingat Jatuh Tempo H-3',
    variables: ['school_name', 'pic_name', 'invoice_number', 'total', 'due_date'],
    bodyTemplate:
      'Pengingat H-3: Tagihan SIAP Sekolah *{{school_name}}* sebesar {{total}} (Invoice {{invoice_number}}) jatuh tempo 3 hari lagi ({{due_date}}). Hubungi tim kami bila butuh bantuan.',
  },
  {
    key: 'billing_remind_h1',
    name: 'Pengingat Jatuh Tempo H-1',
    variables: ['school_name', 'pic_name', 'invoice_number', 'total', 'due_date'],
    bodyTemplate:
      'Pengingat H-1: Besok ({{due_date}}) adalah batas akhir tagihan SIAP Sekolah *{{school_name}}* ({{invoice_number}}, {{total}}). Segera konfirmasi pembayaran untuk mencegah penangguhan otomatis.',
  },
  {
    key: 'school_suspended',
    name: 'Pemberitahuan Penangguhan Layanan',
    variables: ['school_name', 'pic_name', 'reason'],
    bodyTemplate:
      'Halo {{pic_name}}, akses layanan SIAP Sekolah untuk *{{school_name}}* sementara ditangguhkan ({{reason}}). Data sekolah tetap aman. Hubungi tim Sambastech untuk reaktivasi segera.',
  },
  {
    key: 'domain_expiring',
    name: 'Pengingat Perpanjangan Domain .sch.id',
    variables: ['school_name', 'custom_domain', 'expires_at'],
    bodyTemplate:
      'Pengingat domain resmi *{{custom_domain}}* milik {{school_name}} akan berakhir pada {{expires_at}}. Mohon koordinasikan perpanjangan domain .sch.id bersama tim Sambastech.',
  },
] as const;

export const DEFAULT_APP_SETTINGS: Record<string, unknown> = {
  billing: {
    ppnRate: 0,
    graceDays: 7,
    invoicePrefix: 'INV',
    autoSuspend: true,
    bankName: 'Bank BCA',
    bankAccountNumber: '0000000000',
    bankAccountName: 'Sambastech Indonesia',
    companyName: 'Sambastech',
    companyAddress: 'Sambas, Kalimantan Barat',
  },
  wa_gateway: {
    provider: 'fonnte',
    enabled: false,
    senderName: 'SIAP Sekolah',
  },
  branding: {
    brandName: 'SIAP Sekolah',
    brandFullName: 'SIAP (Sistem Informasi Akademik Portal) Sekolah',
    supportWa: '6285156547056',
  },
};

export async function ensureSaasDefaults(prisma: PrismaClient): Promise<void> {
  for (const plan of DEFAULT_PLANS) {
    await prisma.plan.upsert({
      where: { code: plan.code },
      update: {},
      create: {
        code: plan.code,
        name: plan.name,
        description: plan.description,
        monthlyPrice: plan.monthlyPrice,
        yearlyPrice: plan.yearlyPrice,
        maxStudents: plan.maxStudents,
        includedModules: [...plan.includedModules],
        allowCustomDomain: plan.allowCustomDomain,
        trialDays: plan.trialDays,
        isPublic: plan.isPublic,
        sortOrder: plan.sortOrder,
        isActive: true,
      },
    });
  }

  for (const tpl of DEFAULT_WA_TEMPLATES) {
    await prisma.waTemplate.upsert({
      where: { key: tpl.key },
      update: {},
      create: {
        key: tpl.key,
        name: tpl.name,
        bodyTemplate: tpl.bodyTemplate,
        variables: [...tpl.variables],
        isActive: true,
      },
    });
  }

  for (const [key, value] of Object.entries(DEFAULT_APP_SETTINGS)) {
    await prisma.appSetting.upsert({
      where: { key },
      update: {},
      create: { key, value: value as object },
    });
  }
}
