import { MessageCircle, PauseCircle } from 'lucide-react';
import { BRAND, PRIMARY_ORIGIN } from '@/lib/site-host';

export function SuspendedSchool({
  schoolName,
  reason,
}: {
  schoolName: string;
  reason?: string | null;
}) {
  const waHref = `https://wa.me/${BRAND.supportWa}?text=${encodeURIComponent(
    `Halo tim ${BRAND.company}, layanan ${BRAND.name} untuk ${schoolName} sedang ditangguhkan. Mohon bantuan reaktivasi.`,
  )}`;

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50 p-6 text-slate-900">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <span className="flex size-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <PauseCircle className="size-6" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold">Layanan Sementara Ditangguhkan</h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Akses portal <strong>{schoolName}</strong> sedang ditangguhkan sementara
          {reason ? ` (${reason})` : ''}. Seluruh data sekolah tetap tersimpan aman dan dapat
          diaktifkan kembali setelah administrasi diselesaikan.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1e3a8a] px-5 text-sm font-medium text-white hover:bg-[#172554]"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            Hubungi Pengelola
          </a>
          <a
            href={PRIMARY_ORIGIN}
            className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Ke {BRAND.name}
          </a>
        </div>
      </div>
    </main>
  );
}
