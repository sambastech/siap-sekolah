import { ArrowLeft, Code2, ExternalLink, FileText } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';

import { applySchoolFavicon, usePageSeo } from '@/lib/seo';
import { APP_DOMAIN, BRAND } from '@/lib/site-host';

import { LandingFooter } from '../components/landing-footer';
import { LandingHeader } from '../components/landing-header';
import { CONTACT_EMAIL } from '../landing-content';

const EFFECTIVE_DATE = '1 Januari 2026';

export function Component() {
  useEffect(() => {
    applySchoolFavicon(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  usePageSeo({
    title: `Syarat & Ketentuan | ${BRAND.name}`,
    description: `Syarat dan ketentuan penggunaan layanan SaaS ${BRAND.fullName} oleh ${BRAND.company} serta pemberitahuan lisensi GNU AGPL-3.0.`,
    canonicalPath: '/syarat-ketentuan',
    siteName: BRAND.name,
    themeColor: '#1e3a8a',
  });

  return (
    <div className="min-h-[100dvh] bg-[#f8fafc] text-[#0f172a] antialiased">
      <LandingHeader active="legal" />

      <main className="mx-auto max-w-4xl px-4 py-12 lg:py-16">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-[#1e3a8a]"
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>

        <article className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
          <header className="border-b border-slate-200 pb-6">
            <div className="inline-flex items-center gap-2 rounded-lg bg-[#1e3a8a]/8 px-3 py-1.5 text-xs font-semibold text-[#1e3a8a]">
              <FileText className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Ketentuan Layanan SaaS &amp; Lisensi Terbuka</span>
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Syarat &amp; Ketentuan Layanan
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Berlaku efektif mulai {EFFECTIVE_DATE} untuk penggunaan layanan cloud terkelola{' '}
              {BRAND.fullName} ({APP_DOMAIN}) yang disediakan oleh {BRAND.company}.
            </p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-700 sm:text-base">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                1. Ruang Lingkup Layanan
              </h2>
              <p>
                {BRAND.company} menyediakan layanan perangkat lunak sebagai layanan (SaaS) berbasis
                web bernama {BRAND.fullName} untuk membantu operasional akademik, keuangan,
                kehadiran, SPMB, serta publikasi website satuan pendidikan di Indonesia. Layanan
                mencakup penyediaan server cloud, isolasi basis data per sekolah, pencadangan
                berkala, sertifikat SSL/TLS, pembaruan keamanan, dan dukungan teknis sesuai paket
                yang dipilih sekolah.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                2. Pendaftaran, Verifikasi, dan Masa Uji Coba
              </h2>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  Pendaftar menyatakan bertindak secara sah mewakili satuan pendidikan atau yayasan
                  yang didaftarkan serta memberikan data identitas sekolah dan PIC yang benar.
                </li>
                <li>
                  {BRAND.company} berhak melakukan verifikasi sekolah sebelum mengaktifkan subdomain{' '}
                  <span className="font-mono text-slate-900">*.{APP_DOMAIN}</span> dan menolak
                  pendaftaran yang menggunakan identitas fiktif atau subdomain terlarang.
                </li>
                <li>
                  Setiap sekolah baru berhak atas masa uji coba (trial) gratis sesuai ketentuan
                  paket yang dipilih tanpa kewajiban pembayaran di muka.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                3. Paket Langganan, Penagihan, dan Penangguhan
              </h2>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  Setelah masa uji coba berakhir, sekolah dapat melanjutkan layanan dengan memilih
                  siklus penagihan bulanan atau tahunan sesuai daftar tarif yang berlaku.
                </li>
                <li>
                  Faktur langganan dan pengingat jatuh tempo dikirimkan kepada kontak PIC sekolah
                  sebelum tanggal berakhirnya periode aktif.
                </li>
                <li>
                  Apabila pembayaran melewati masa tenggang (grace period) yang ditentukan, akses
                  portal sekolah dapat ditangguhkan sementara. Penangguhan akses tidak menghapus
                  data sekolah selama masa retensi 30 hari kalender, dan layanan diaktifkan kembali
                  segera setelah pembayaran terkonfirmasi.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                4. Bantuan Pendaftaran Domain .sch.id
              </h2>
              <p>
                Bagi sekolah yang mengajukan bantuan domain resmi .sch.id, tim {BRAND.company}{' '}
                membantu pengumpulan persyaratan administrasi ke registar resmi PANDI serta
                konfigurasi teknis DNS dan SSL. Kepemilikan domain resmi tetap terdaftar atas nama
                satuan pendidikan terkait. Biaya registrasi atau perpanjangan tahunan domain .sch.id
                mengikuti ketentuan paket atau kesepakatan tertulis bersama sekolah.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                5. Kepemilikan Data dan Etika Penggunaan
              </h2>
              <p>
                Seluruh data akademik, keuangan, berita website, dan dokumen yang diunggah sekolah
                sepenuhnya tetap menjadi milik sekolah. Sekolah bertanggung jawab menjaga
                kerahasiaan kredensial akun staf serta memastikan konten yang dipublikasikan pada
                website sekolah tidak melanggar hukum Republik Indonesia, hak cipta pihak ketiga,
                atau ketentuan keamanan sistem.
              </p>
            </section>

            <section className="space-y-3 rounded-xl border border-[#1e3a8a]/20 bg-[#1e3a8a]/[0.03] p-5">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                6. Lisensi Perangkat Lunak Terbuka (GNU AGPL-3.0)
              </h2>
              <p>
                Perangkat lunak {BRAND.name} didistribusikan di bawah lisensi sumber terbuka{' '}
                <strong className="text-slate-900">
                  GNU Affero General Public License versi 3.0 (GNU AGPL-3.0)
                </strong>
                . Sesuai Section 13 lisensi GNU AGPL-3.0, setiap pengguna yang berinteraksi dengan
                layanan ini melalui jaringan berhak memperoleh salinan lengkap kode sumber yang
                bersesuaian secara terbuka melalui repositori publik resmi kami.
              </p>
              <p>
                Lisensi kode sumber terbuka tidak mengurangi ketentuan komersial layanan SaaS
                terkelola ini. Biaya langganan yang dibayarkan sekolah merupakan imbalan atas
                infrastruktur server cloud, ruang penyimpanan, pencadangan otomatis, pengelolaan
                domain dan SSL, pemeliharaan operasional, serta dukungan teknis oleh {BRAND.company}
                .
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href={BRAND.sourceRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-4 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#1d4ed8]"
                >
                  <Code2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Akses Kode Sumber (GitHub)</span>
                </a>
                <a
                  href={BRAND.licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold whitespace-nowrap text-slate-900 transition-colors hover:border-[#1e3a8a] hover:text-[#1e3a8a]"
                >
                  <span>Teks Lisensi GNU AGPL-3.0</span>
                  <ExternalLink className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </a>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                7. Ketersediaan Layanan dan Hukum yang Berlaku
              </h2>
              <p>
                {BRAND.company} berupaya menjaga ketersediaan sistem secara optimal dan mengabarkan
                pemeliharaan terjadwal sebelumnya kepada sekolah pelanggan. Syarat &amp; Ketentuan
                ini tunduk dan ditafsirkan berdasarkan hukum Negara Kesatuan Republik Indonesia.
                Apabila timbul pertanyaan atau kebutuhan perjanjian kerja sama khusus untuk yayasan
                atau dinas pendidikan, silakan hubungi kami melalui{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-semibold text-[#1e3a8a] hover:underline"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </section>
          </div>

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-sm text-slate-600">
            <span>Pelajari bagaimana data sekolah dilindungi:</span>
            <Link
              to="/kebijakan-privasi"
              className="font-semibold text-[#1e3a8a] hover:text-[#1d4ed8] hover:underline"
            >
              Kebijakan Privasi (UU PDP)
            </Link>
          </footer>
        </article>
      </main>

      <LandingFooter />
    </div>
  );
}
