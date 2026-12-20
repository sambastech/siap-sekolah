import { BRAND, PRIMARY_ORIGIN } from '@/lib/site-host';

export function UnregisteredDomain({ host }: { host: string }) {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50 p-6 text-slate-900">
      <div className="flex max-w-md flex-col gap-3 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <h1 className="text-xl font-semibold">Domain belum terhubung</h1>
        <p className="text-sm text-slate-600">
          Alamat <strong className="break-all">{host}</strong> belum terdaftar atau belum diaktifkan
          di {BRAND.name}. Bila Anda pengelola sekolah, hubungi tim {BRAND.company} untuk
          menyelesaikan pengaturan domain.
        </p>
        <a
          href={PRIMARY_ORIGIN}
          className="mx-auto mt-2 inline-flex min-h-11 items-center rounded-lg bg-[#1e3a8a] px-5 text-sm font-medium text-white hover:bg-[#172554]"
        >
          Buka {BRAND.name}
        </a>
      </div>
    </main>
  );
}
