import { ArrowLeft, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';

import { applySchoolFavicon, usePageSeo } from '@/lib/seo';
import { APP_DOMAIN, BRAND } from '@/lib/site-host';

import { LandingFooter } from '../components/landing-footer';
import { LandingHeader } from '../components/landing-header';
import { buildWhatsAppUrl, CONTACT_EMAIL } from '../landing-content';

const EFFECTIVE_DATE = '1 Januari 2026';

export function Component() {
  useEffect(() => {
    applySchoolFavicon(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  usePageSeo({
    title: `Kebijakan Privasi | ${BRAND.name}`,
    description: `Kebijakan pelindungan data pribadi ${BRAND.fullName} oleh ${BRAND.company} sesuai UU No. 27 Tahun 2022 (UU PDP).`,
    canonicalPath: '/kebijakan-privasi',
    siteName: BRAND.name,
    themeColor: '#1e3a8a',
  });

  const waHref = buildWhatsAppUrl(
    `Halo tim ${BRAND.company}, saya ingin menanyakan terkait Kebijakan Privasi dan pelindungan data di ${BRAND.name}.`,
  );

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
              <ShieldCheck className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Kepatuhan UU PDP No. 27 Tahun 2022</span>
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Kebijakan Privasi
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Berlaku efektif mulai {EFFECTIVE_DATE} untuk seluruh layanan {BRAND.fullName} (
              {APP_DOMAIN}) yang dikelola oleh {BRAND.company}.
            </p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-700 sm:text-base">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                1. Peran Pengendali dan Prosesor Data Pribadi
              </h2>
              <p>
                Sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP),
                satuan pendidikan (sekolah atau yayasan pelanggan) bertindak sebagai{' '}
                <strong className="text-slate-900">Pengendali Data Pribadi</strong> atas seluruh
                data peserta didik, orang tua/wali, guru, dan tenaga kependidikan yang dimasukkan ke
                dalam portal sekolah.
              </p>
              <p>
                {BRAND.company} sebagai penyelenggara platform {BRAND.name} bertindak sebagai{' '}
                <strong className="text-slate-900">Prosesor Data Pribadi</strong> yang memproses dan
                menyimpan data tersebut semata-mata berdasarkan instruksi sekolah dan perjanjian
                layanan, serta sebagai Pengendali Data terbatas atas data pendaftaran dan penagihan
                penanggung jawab (PIC) sekolah.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                2. Kategori Data Pribadi yang Diproses
              </h2>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong className="text-slate-900">Data Institusi &amp; PIC:</strong> nama
                  sekolah, NPSN, jenjang pendidikan, alamat, nama PIC, alamat email, dan nomor
                  WhatsApp untuk verifikasi pendaftaran serta komunikasi layanan.
                </li>
                <li>
                  <strong className="text-slate-900">Data Peserta Didik &amp; Wali:</strong> nama,
                  NIS/NISN, kelas/rombel, data kehadiran, nilai rapor, ujian CBT, tabungan, tagihan
                  SPP, dan kontak wali murid. Pemrosesan data anak di bawah umur dilakukan atas
                  kewenangan resmi satuan pendidikan dan persetujuan orang tua atau wali sesuai
                  Pasal 25 UU PDP.
                </li>
                <li>
                  <strong className="text-slate-900">Data Guru &amp; Tenaga Kependidikan:</strong>{' '}
                  identitas pegawai, penugasan mengajar, jadwal piket, dan hak akses peran sistem.
                </li>
                <li>
                  <strong className="text-slate-900">Data Teknis &amp; Audit:</strong> log aktivitas
                  pengguna, waktu masuk sistem, serta alamat IP untuk pencegahan penyalahgunaan dan
                  jejak audit sekolah.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                3. Tujuan Pemrosesan dan Larangan Komersialisasi
              </h2>
              <p>
                Data pribadi diproses khusus untuk menyelenggarakan administrasi akademik, keuangan
                sekolah, komunikasi wali murid, penerbitan subdomain atau domain resmi .sch.id,
                pencadangan sistem, serta dukungan teknis. {BRAND.company} tidak pernah menjual,
                menyewakan, atau membagikan data peserta didik dan sekolah kepada pihak ketiga untuk
                kepentingan periklanan atau profil komersial.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                4. Arsitektur Isolasi dan Keamanan Data
              </h2>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong className="text-slate-900">Isolasi Tenant di Level Basis Data:</strong>{' '}
                  setiap sekolah dipisahkan secara ketat melalui PostgreSQL Row-Level Security (RLS)
                  berdasarkan identitas sekolah sehingga data satu sekolah tidak dapat diakses oleh
                  sekolah lain.
                </li>
                <li>
                  <strong className="text-slate-900">Keamanan Sesi &amp; Transmisi:</strong> seluruh
                  lalu lintas terenkripsi melalui HTTPS/TLS. Sesi masuk menggunakan cookie HttpOnly
                  yang terikat khusus pada host subdomain atau domain resmi masing-masing sekolah.
                </li>
                <li>
                  <strong className="text-slate-900">Kontrol Akses Berbasis Peran:</strong> admin
                  sekolah mengatur izin secara terperinci untuk kepala sekolah, bendahara, guru, dan
                  wali kelas, dilengkapi pencatatan log audit.
                </li>
                <li>
                  <strong className="text-slate-900">Notifikasi Insiden Keamanan:</strong> apabila
                  terjadi kegagalan pelindungan data pribadi, {BRAND.company} menyampaikan
                  pemberitahuan tertulis kepada pihak sekolah maksimal dalam 3x24 jam sesuai Pasal
                  46 UU PDP beserta langkah penanganannya.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                5. Retensi, Ekspor, dan Penghapusan Data
              </h2>
              <p>
                Data sekolah disimpan selama masa uji coba atau langganan aktif. Apabila sekolah
                memilih berhenti berlangganan, sekolah berhak mengekspor data operasionalnya selama
                masa tenggang 30 hari kalender. Setelah masa retensi berakhir atau berdasarkan
                permohonan resmi tertulis dari Kepala Sekolah atau Yayasan, seluruh data sekolah
                beserta salinan cadangan terkait akan dihapus secara permanen dari server produksi.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                6. Hak Subjek Data Pribadi
              </h2>
              <p>
                Siswa, orang tua/wali, guru, dan staf berhak memperoleh informasi pemrosesan data,
                memperbaiki ketidakakuratan data, mendapatkan salinan data, maupun meminta
                penghapusan data sesuai ketentuan UU PDP. Permintaan terkait data internal sekolah
                dapat diajukan melalui Administrator Sekolah terkait, dan tim {BRAND.company} akan
                membantu pemenuhan teknisnya.
              </p>
            </section>

            <section className="rounded-xl border border-slate-200 bg-[#f8fafc] p-5">
              <h2 className="text-base font-bold text-slate-900">
                7. Kontak Pelindungan Data Pribadi
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Pertanyaan mengenai kebijakan privasi, audit keamanan, atau permintaan pemrosesan
                data dapat disampaikan kepada tim {BRAND.company} melalui saluran resmi berikut:
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Privasi Data ${BRAND.name}`)}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold whitespace-nowrap text-slate-900 transition-colors hover:border-[#1e3a8a] hover:text-[#1e3a8a]"
                >
                  <Mail className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>{CONTACT_EMAIL}</span>
                </a>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-4 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#1d4ed8]"
                >
                  <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>WhatsApp Tim {BRAND.company}</span>
                </a>
              </div>
            </section>
          </div>

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-sm text-slate-600">
            <span>Baca juga dokumen hukum layanan terkait:</span>
            <Link
              to="/syarat-ketentuan"
              className="font-semibold text-[#1e3a8a] hover:text-[#1d4ed8] hover:underline"
            >
              Syarat &amp; Ketentuan Layanan
            </Link>
          </footer>
        </article>
      </main>

      <LandingFooter />
    </div>
  );
}
