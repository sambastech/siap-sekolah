import { CheckCircle2, MessageCircle } from 'lucide-react';

import { APP_DOMAIN, BRAND } from '@/lib/site-host';

import { buildWhatsAppUrl } from '../landing-content';
import type { SignupResponse } from '../signup-validation';

interface SignupConfirmationProps {
  submitted: SignupResponse;
  onReset: () => void;
}

export function SignupConfirmation({ submitted, onReset }: SignupConfirmationProps) {
  const waHref = buildWhatsAppUrl(
    `Halo tim ${BRAND.company}, saya baru mendaftarkan ${submitted.schoolName} (${submitted.desiredSlug}.${APP_DOMAIN}) di ${BRAND.name}. Mohon dibantu proses verifikasi.`,
  );

  return (
    <div className="mt-8 rounded-xl border border-emerald-200 bg-[#f8fafc] p-6 shadow-xs sm:p-8">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
          <CheckCircle2 className="size-6" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-xl font-bold text-slate-900">
            Pendaftaran Sekolah Berhasil Diterima
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{submitted.message}</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-slate-500">Nama Sekolah</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{submitted.schoolName}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Alamat Subdomain Dipesan</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#1e3a8a]">
            https://{submitted.desiredSlug}.{APP_DOMAIN}
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-2.5">
        <h4 className="text-sm font-semibold text-slate-900">Langkah Selanjutnya</h4>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
          <li>
            Tim {BRAND.company} memverifikasi data sekolah dan ketersediaan subdomain dalam 1 hari
            kerja.
          </li>
          <li>
            Tautan portal sekolah dan kredensial admin awal dikirimkan langsung ke WhatsApp PIC yang
            terdaftar.
          </li>
          <li>
            Sekolah dapat mulai mencoba seluruh modul paket atau menjadwalkan pendampingan impor
            data Dapodik dan pendaftaran domain .sch.id.
          </li>
        </ol>
      </div>

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-5 text-sm font-semibold whitespace-nowrap text-white shadow-xs transition-all hover:bg-[#1d4ed8] active:translate-y-px"
        >
          <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Konfirmasi via WhatsApp</span>
        </a>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold whitespace-nowrap text-slate-900 transition-colors hover:bg-slate-100"
        >
          Daftarkan Sekolah Lain
        </button>
      </div>
    </div>
  );
}
