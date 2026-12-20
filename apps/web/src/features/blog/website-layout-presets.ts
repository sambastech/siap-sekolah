import { type WebsiteLayoutPreset } from './types';

export const LAYOUT_PRESET_OPTIONS: {
  id: WebsiteLayoutPreset;
  name: string;
  description: string;
}[] = [
  {
    id: 'classic',
    name: 'Editorial Hero',
    description:
      'Formal & institusional: foto gedung layar penuh, header klasik, sambutan menonjol. Netral untuk semua jenjang, TK sampai SMA/SMK.',
  },
  {
    id: 'modern-split',
    name: 'Modern Split',
    description:
      'Ceria & ramah: header kapsul melayang, bento grid warna-warni, galeri program yang bisa digeser. Bisa untuk semua jenjang, paling pas untuk TK/SD.',
  },
  {
    id: 'portal',
    name: 'Surat Kabar',
    description:
      'Gaya koran: masthead serif, kolom editorial sambutan, lalu halaman berita. Bisa untuk semua jenjang yang aktif berbagi berita.',
  },
  {
    id: 'vocational',
    name: 'Vokasi & Industri',
    description:
      'Tegas & teknis bernuansa gelap dengan alur belajar per jenjang (PKL untuk SMK/MAK). Bisa untuk semua jenjang.',
  },
  {
    id: 'madrasah',
    name: 'Madrasah & Kemenag',
    description:
      'Resmi & teduh ala portal madrasah Kemenag (MAN IC / MTsN / MIN): top bar instansi, bingkai aksen emas, tipografi serif berwibawa.',
  },
  {
    id: 'minimal',
    name: 'Minimalis',
    description:
      'Bersih & tenang: latar putih, huruf besar, garis tipis, tanpa hiasan. Pas untuk sekolah yang ingin tampil modern dan rapi.',
  },
  {
    id: 'playful',
    name: 'Ceria Warna-warni',
    description:
      'Warna pastel, sudut membulat, dan gelombang. Paling pas untuk TK/RA dan SD/MI, tetap bisa dipakai jenjang lain.',
  },
  {
    id: 'prestige',
    name: 'Akademi Prestisius',
    description:
      'Gelap berpadu warna aksen keemasan, huruf serif, bingkai tipis. Berkesan bergengsi untuk sekolah unggulan di semua jenjang.',
  },
  {
    id: 'nature',
    name: 'Hijau Asri',
    description:
      'Nuansa alam & lingkungan: warna bumi, bentuk organik, ikon daun. Cocok untuk sekolah Adiwiyata atau sekolah alam.',
  },
  {
    id: 'gradient',
    name: 'Kampus Modern',
    description:
      'Tegas & akademis ala portal kampus unggulan (ITB/UI/UGM): hero slideshow formal, bilah statistik menempel, berita utama & daftar pengumuman.',
  },
  {
    id: 'nusantara',
    name: 'Nusantara Hangat',
    description:
      'Editorial hangat bernuansa krem-batu & tipografi serif berwibawa dengan kartu slideshow foto berbingkai emas. Cocok untuk SD, SMP, SMA & sekolah negeri/swasta.',
  },
  {
    id: 'bento',
    name: 'Bento Modern',
    description:
      'Tata letak Bento modern & responsif dengan kartu slideshow foto interaktif + thumbnail, metrik cepat, dan kartu keunggulan kontras bersih.',
  },
];
