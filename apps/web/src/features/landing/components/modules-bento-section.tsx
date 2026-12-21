import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Globe,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router';

const ACADEMIC_TAGS = [
  'Data Siswa Dapodik',
  'Rombel & Kenaikan Kelas',
  'Nilai & Rapor',
  'Ujian Online CBT',
];

const FINANCE_TAGS = ['Tagihan & SPP', 'Pembayaran Zeny', 'Tabungan Siswa', 'Laporan Kas'];

const ATTENDANCE_TAGS = [
  'Absensi Harian',
  'Kepegawaian & PTK',
  'Jadwal Piket',
  'Agenda Persuratan',
];

const WEBSITE_TAGS = ['12 Tema Resmi', 'Slideshow & Galeri', 'SPMB Online', 'Upload Foto Langsung'];

const STUDENT_AFFAIRS_TAGS = [
  'Kedisiplinan & Poin',
  'Sekolah Aman',
  '7 Kebiasaan KAIH',
  'E-Voting OSIS',
  'Perpustakaan',
  'Inventaris Aset',
];

const PORTAL_TAGS = [
  'Portal Mobile Wali',
  'PKL & Mitra DUDI',
  'Tracer Study Alumni',
  'Permohonan Legalisir',
];

export function ModulesBentoSection() {
  return (
    <section id="modul" className="scroll-mt-20 border-t border-slate-200 bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Seluruh Operasional Sekolah dalam Satu Portal
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Delapan belas modul terhubung dalam enam domain kerja untuk admin, bendahara, guru,
            siswa, dan orang tua.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <article className="flex flex-col justify-between rounded-2xl bg-[#14377a] p-6 text-white shadow-sm sm:p-8 lg:col-span-7">
            <div>
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-white/15 text-white">
                <BookOpen className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-bold tracking-tight text-white">
                Akademik, Dapodik &amp; Ujian CBT
              </h3>
              <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-slate-200 sm:text-base">
                Kelola data induk peserta didik sesuai struktur Dapodik, rombongan belajar, input
                nilai Kurikulum Merdeka, cetak rapor, hingga ujian berbasis komputer dengan analisis
                butir soal.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {ACADEMIC_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-white/12 px-3 py-1 text-xs font-medium text-white"
                >
                  {tag}
                </span>
              ))}
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7 lg:col-span-5">
            <div>
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-[#14377a]/8 text-[#14377a]">
                <Wallet className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-bold tracking-tight text-slate-900">
                Keuangan SPP &amp; Tagihan Otomatis
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Susun tagihan SPP rutin, potongan biaya, pembayaran kasir maupun tautan bayar Zeny,
                rekap tunggakan per kelas, dan rekening tabungan siswa yang transparan bagi orang
                tua.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {FINANCE_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7 lg:col-span-4">
            <div>
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-[#14377a]/8 text-[#14377a]">
                <ClipboardCheck className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
                Absensi &amp; Kepegawaian
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Catat kehadiran harian siswa, rekap bulanan, direktori guru dan PTK, jadwal piket,
                serta disposisi surat masuk dan keluar.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {ATTENDANCE_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-slate-100 p-6 sm:p-7 lg:col-span-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
              <div className="flex flex-col justify-between md:col-span-7">
                <div>
                  <span className="inline-flex size-10 items-center justify-center rounded-lg bg-white text-[#14377a] shadow-xs">
                    <Globe className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-xl font-bold tracking-tight text-slate-900">
                    Website 12 Tema, Galeri &amp; SPMB
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Publikasikan profil sekolah, kartu slideshow foto, galeri Lightbox, berita, buku
                    tamu QR, dan formulir SPMB online dengan 12 tema resmi anti-monoton.
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {WEBSITE_TAGS.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-5">
                  <Link
                    to="/tema"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14377a] transition-colors hover:text-[#1d4ed8]"
                  >
                    <span>Lihat 12 Tema</span>
                    <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="md:col-span-5">
                <img
                  src="/images/landing-themes.jpg"
                  alt="Pratinjau variasi tampilan website sekolah pada laptop dan tablet"
                  width={1280}
                  height={720}
                  loading="lazy"
                  className="aspect-[16/10] w-full rounded-xl bg-slate-200 object-cover shadow-xs"
                />
              </div>
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7 lg:col-span-6">
            <div>
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-[#14377a]/8 text-[#14377a]">
                <ShieldCheck className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
                Kesiswaan &amp; Sekolah Aman
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Dukung pembinaan karakter melalui pencatatan poin kedisiplinan, kanal aduan rahasia
                Sekolah Aman, jurnal 7 Kebiasaan Anak Indonesia Hebat, e-voting OSIS, perpustakaan,
                dan inventaris aset.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {STUDENT_AFFAIRS_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7 lg:col-span-6">
            <div>
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-[#14377a]/8 text-[#14377a]">
                <Smartphone className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
                Portal Siswa &amp; Orang Tua
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Akses ramah ponsel bagi siswa dan wali untuk memantau tagihan SPP, kehadiran harian,
                nilai rapor, jurnal PKL bersama mitra DUDI, serta tracer study dan legalisir alumni.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {PORTAL_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
