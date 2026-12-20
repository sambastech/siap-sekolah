export type LetterPreset = {
  name: string;
  subject: string;
  audience: 'NONE' | 'STUDENT' | 'TEACHER';
  body: string;
};

export const LETTER_PRESETS: LetterPreset[] = [
  {
    name: 'Surat keterangan aktif',
    subject: 'Surat Keterangan Aktif Belajar',
    audience: 'STUDENT',
    body: `Yang bertanda tangan di bawah ini, {{kepala.jabatan}} {{sekolah.nama}}, menerangkan bahwa:

Nama: {{siswa.nama}}
NIS / NISN: {{siswa.nis}} / {{siswa.nisn}}
Kelas: {{siswa.kelas}}

adalah benar siswa {{sekolah.nama}} yang masih aktif mengikuti kegiatan belajar pada tahun ajaran berjalan.

Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.`,
  },
  {
    name: 'Surat undangan',
    subject: 'Undangan',
    audience: 'NONE',
    body: `Dengan hormat,

Sehubungan dengan kegiatan ............, kami mengundang Bapak/Ibu untuk hadir pada:

Hari, tanggal: ............
Waktu: ............
Tempat: {{sekolah.nama}}
Acara: ............

Atas perhatian dan kehadiran Bapak/Ibu, kami mengucapkan terima kasih.`,
  },
  {
    name: 'Surat tugas',
    subject: 'Surat Tugas',
    audience: 'TEACHER',
    body: `Yang bertanda tangan di bawah ini, {{kepala.jabatan}} {{sekolah.nama}}, menugaskan kepada:

Nama: {{pegawai.nama}}
NIP: {{pegawai.nip}}

untuk melaksanakan tugas ............ pada tanggal ............ bertempat di ............

Demikian surat tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab.`,
  },
  {
    name: 'Surat dispensasi',
    subject: 'Permohonan Dispensasi',
    audience: 'STUDENT',
    body: `Dengan hormat,

Kami memberitahukan bahwa siswa berikut:

Nama: {{siswa.nama}}
NIS: {{siswa.nis}}
Kelas: {{siswa.kelas}}

diberikan dispensasi tidak mengikuti kegiatan belajar pada tanggal ............ karena mengikuti kegiatan ............

Demikian surat ini kami sampaikan. Atas perhatiannya kami ucapkan terima kasih.`,
  },
];

export const PLACEHOLDERS = [
  'siswa.nama',
  'siswa.nis',
  'siswa.nisn',
  'siswa.kelas',
  'siswa.jenis_kelamin',
  'siswa.tanggal_lahir',
  'pegawai.nama',
  'pegawai.nip',
  'pegawai.nuptk',
  'sekolah.nama',
  'sekolah.npsn',
  'sekolah.alamat',
  'kepala.nama',
  'kepala.nip',
  'kepala.jabatan',
  'tanggal',
] as const;

export function fillPlaceholders(text: string, values: Record<string, string>) {
  return text.replace(/\{\{\s*([a-z_.]+)\s*\}\}/g, (all, key: string) =>
    key in values ? values[key] : all,
  );
}
