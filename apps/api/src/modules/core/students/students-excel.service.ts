import { Injectable } from '@nestjs/common';
import { buildWorkbookBuffer, readFirstSheetRows } from '../../../common/excel/excel.util.js';
import { studentScopeWhere } from '../../../common/scope/student-scope.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { Gender, GuardianRelation } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { parseYmd, todayIn, ymd, YMD_RE } from '../../../common/utils/dates.js';
import type { ListStudentsQueryDto } from './dto/student.dto.js';
import { assertStudentQuota } from './students.service.js';

export interface ExcelImportResult {
  dryRun: boolean;
  totalRows: number;
  validCount: number;
  importedCount: number;
  errors: { row: number; message: string }[];
}

function parseGender(raw: string): Gender | null {
  const v = raw.trim().toUpperCase();
  if (v === 'L' || v === 'M' || v === 'MALE' || v === 'LAKI-LAKI' || v === 'LAKI LAKI') {
    return 'MALE';
  }
  if (v === 'P' || v === 'F' || v === 'FEMALE' || v === 'PEREMPUAN') {
    return 'FEMALE';
  }
  return null;
}

function parseRelation(raw: string): GuardianRelation {
  const v = raw.trim().toUpperCase();
  if (v === 'AYAH' || v === 'FATHER' || v === 'BAPAK') return 'FATHER';
  if (v === 'IBU' || v === 'MOTHER') return 'MOTHER';
  return 'GUARDIAN';
}

@Injectable()
export class StudentsExcelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async buildTemplate(access: Access): Promise<Buffer> {
    const activeYear = await this.prisma.academicYear.findFirst({
      where: { schoolId: access.schoolId, isActive: true },
      select: { id: true, name: true },
    });
    const classrooms = activeYear
      ? await this.prisma.classroom.findMany({
          where: { schoolId: access.schoolId, academicYearId: activeYear.id },
          select: { name: true, gradeLevel: { select: { name: true } } },
          orderBy: [{ gradeLevel: { order: 'asc' } }, { name: 'asc' }],
        })
      : [];

    return buildWorkbookBuffer([
      {
        name: 'Data Siswa',
        columns: [
          { header: 'nis', key: 'nis', width: 16 },
          { header: 'nisn', key: 'nisn', width: 18 },
          { header: 'nama', key: 'nama', width: 28 },
          { header: 'jenis_kelamin', key: 'jenis_kelamin', width: 15 },
          { header: 'tanggal_lahir', key: 'tanggal_lahir', width: 16 },
          { header: 'kelas', key: 'kelas', width: 18 },
          { header: 'nama_wali', key: 'nama_wali', width: 24 },
          { header: 'telepon_wali', key: 'telepon_wali', width: 18 },
          { header: 'hubungan_wali', key: 'hubungan_wali', width: 16 },
        ],
        rows: [
          {
            nis: '269001',
            nisn: '0091234567',
            nama: 'Contoh Nama Siswa',
            jenis_kelamin: 'L',
            tanggal_lahir: '2010-05-14',
            kelas: classrooms[0]?.name ?? '',
            nama_wali: 'Bapak Contoh',
            telepon_wali: '081234567890',
            hubungan_wali: 'AYAH',
          },
        ],
      },
      {
        name: 'Referensi Kelas',
        columns: [
          { header: 'Nama Kelas', key: 'name', width: 24 },
          { header: 'Tingkat', key: 'grade', width: 14 },
          { header: 'Tahun Ajaran', key: 'year', width: 18 },
        ],
        rows: classrooms.map((c) => ({
          name: c.name,
          grade: c.gradeLevel.name,
          year: activeYear?.name ?? '',
        })),
      },
      {
        name: 'Petunjuk',
        columns: [
          { header: 'Kolom', key: 'col', width: 18 },
          { header: 'Wajib', key: 'req', width: 10 },
          { header: 'Keterangan', key: 'desc', width: 64 },
        ],
        rows: [
          { col: 'nis', req: 'Ya', desc: 'Nomor Induk Siswa, harus unik di sekolah.' },
          {
            col: 'nisn',
            req: 'Tidak',
            desc: 'Nomor Induk Siswa Nasional (opsional, unik bila diisi).',
          },
          { col: 'nama', req: 'Ya', desc: 'Nama lengkap siswa.' },
          { col: 'jenis_kelamin', req: 'Ya', desc: 'Isi L (Laki-laki) atau P (Perempuan).' },
          { col: 'tanggal_lahir', req: 'Tidak', desc: 'Format YYYY-MM-DD, contoh 2010-05-14.' },
          { col: 'kelas', req: 'Tidak', desc: 'Harus sama persis dengan sheet Referensi Kelas.' },
          { col: 'nama_wali', req: 'Tidak', desc: 'Nama orang tua / wali murid (opsional).' },
          { col: 'telepon_wali', req: 'Tidak', desc: 'Nomor telepon wali murid.' },
          { col: 'hubungan_wali', req: 'Tidak', desc: 'Isi AYAH, IBU, atau WALI (default WALI).' },
        ],
      },
    ]);
  }

  async exportExcel(access: Access, q: ListStudentsQueryDto): Promise<Buffer> {
    const where: Prisma.StudentWhereInput = {
      schoolId: access.schoolId,
      AND: [studentScopeWhere(access, 'core.student.read')],
      ...(q.status ? { status: q.status } : {}),
      ...(q.classroomId
        ? { enrollments: { some: { classroomId: q.classroomId, status: 'ACTIVE' } } }
        : {}),
      ...(q.search
        ? {
            OR: [
              { name: { contains: q.search, mode: 'insensitive' } },
              { nis: { contains: q.search, mode: 'insensitive' } },
              { nisn: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const students = await this.prisma.student.findMany({
      where,
      select: {
        nis: true,
        nisn: true,
        name: true,
        gender: true,
        birthDate: true,
        status: true,
        enrollments: {
          where: { status: 'ACTIVE' },
          select: { classroom: { select: { name: true } } },
          orderBy: { startDate: 'desc' },
          take: 1,
        },
        guardians: {
          select: {
            relation: true,
            guardian: { select: { name: true, phone: true } },
          },
          take: 1,
        },
      },
      orderBy: [{ nis: 'asc' }],
      take: 5000,
    });

    const STATUS_ID: Record<string, string> = {
      ACTIVE: 'Aktif',
      GRADUATED: 'Lulus',
      TRANSFERRED: 'Pindah',
      DROPPED: 'Keluar',
    };

    return buildWorkbookBuffer([
      {
        name: 'Daftar Siswa',
        columns: [
          { header: 'NIS', key: 'nis', width: 16 },
          { header: 'NISN', key: 'nisn', width: 18 },
          { header: 'Nama Lengkap', key: 'name', width: 30 },
          { header: 'L/P', key: 'gender', width: 10 },
          { header: 'Tanggal Lahir', key: 'birthDate', width: 15 },
          { header: 'Kelas Aktif', key: 'classroom', width: 18 },
          { header: 'Status', key: 'status', width: 14 },
          { header: 'Wali Murid', key: 'guardian', width: 24 },
          { header: 'Telepon Wali', key: 'guardianPhone', width: 18 },
        ],
        rows: students.map((s) => ({
          nis: s.nis,
          nisn: s.nisn ?? '',
          name: s.name,
          gender: s.gender === 'MALE' ? 'L' : 'P',
          birthDate: s.birthDate ? ymd(s.birthDate) : '',
          classroom: s.enrollments[0]?.classroom.name ?? '',
          status: STATUS_ID[s.status] ?? s.status,
          guardian: s.guardians[0]?.guardian.name ?? '',
          guardianPhone: s.guardians[0]?.guardian.phone ?? '',
        })),
      },
    ]);
  }

  async importExcel(access: Access, buffer: Buffer, dryRun: boolean): Promise<ExcelImportResult> {
    const { rows } = await readFirstSheetRows(buffer, 2000);
    if (rows.length === 0) {
      return { dryRun, totalRows: 0, validCount: 0, importedCount: 0, errors: [] };
    }

    const [school, activeYear, existingStudents] = await Promise.all([
      this.prisma.school.findUnique({
        where: { id: access.schoolId },
        select: { timezone: true },
      }),
      this.prisma.academicYear.findFirst({
        where: { schoolId: access.schoolId, isActive: true },
        select: { id: true },
      }),
      this.prisma.student.findMany({
        where: { schoolId: access.schoolId },
        select: { nis: true, nisn: true },
      }),
    ]);

    const classrooms = activeYear
      ? await this.prisma.classroom.findMany({
          where: { schoolId: access.schoolId, academicYearId: activeYear.id },
          select: { id: true, name: true },
        })
      : [];
    const classroomByName = new Map(classrooms.map((c) => [c.name.trim().toLowerCase(), c.id]));

    const existingNis = new Set(existingStudents.map((s) => s.nis.toLowerCase()));
    const existingNisn = new Set(
      existingStudents.filter((s) => s.nisn).map((s) => s.nisn!.toLowerCase()),
    );
    const seenNis = new Set<string>();
    const seenNisn = new Set<string>();

    const errors: { row: number; message: string }[] = [];
    const validRows: {
      nis: string;
      nisn: string | null;
      name: string;
      gender: Gender;
      birthDate: Date | null;
      classroomId: string | null;
      guardianName: string | null;
      guardianPhone: string | null;
      guardianRelation: GuardianRelation;
    }[] = [];

    for (const r of rows) {
      const nis = (r.values.nis ?? '').trim();
      const nisn = (r.values.nisn ?? '').trim() || null;
      const name = (r.values.nama ?? r.values.name ?? '').trim();
      const genderRaw = r.values.jenis_kelamin ?? r.values.gender ?? r.values.lp ?? '';
      const birthRaw = (r.values.tanggal_lahir ?? r.values.birth_date ?? '').trim();
      const classRaw = (r.values.kelas ?? r.values.classroom ?? '').trim();
      const guardianName = (r.values.nama_wali ?? r.values.guardian_name ?? '').trim() || null;
      const guardianPhone = (r.values.telepon_wali ?? r.values.guardian_phone ?? '').trim() || null;
      const guardianRelRaw = r.values.hubungan_wali ?? r.values.guardian_relation ?? '';

      const rowErrs: string[] = [];
      if (!nis) rowErrs.push('NIS wajib diisi');
      else if (existingNis.has(nis.toLowerCase())) rowErrs.push(`NIS "${nis}" sudah terdaftar`);
      else if (seenNis.has(nis.toLowerCase())) rowErrs.push(`NIS "${nis}" duplikat di dalam file`);

      if (nisn) {
        if (existingNisn.has(nisn.toLowerCase())) rowErrs.push(`NISN "${nisn}" sudah terdaftar`);
        else if (seenNisn.has(nisn.toLowerCase())) {
          rowErrs.push(`NISN "${nisn}" duplikat di dalam file`);
        }
      }

      if (!name) rowErrs.push('Nama wajib diisi');

      const gender = parseGender(genderRaw);
      if (!gender) rowErrs.push('Jenis kelamin harus L atau P');

      let birthDate: Date | null = null;
      if (birthRaw) {
        if (!YMD_RE.test(birthRaw)) rowErrs.push('Format tanggal_lahir harus YYYY-MM-DD');
        else birthDate = parseYmd(birthRaw);
      }

      let classroomId: string | null = null;
      if (classRaw) {
        const found = classroomByName.get(classRaw.toLowerCase());
        if (!found) {
          rowErrs.push(`Kelas "${classRaw}" tidak ditemukan pada tahun ajaran aktif`);
        } else {
          classroomId = found;
        }
      }

      if (rowErrs.length > 0) {
        errors.push({ row: r.rowNumber, message: rowErrs.join('; ') });
        continue;
      }

      seenNis.add(nis.toLowerCase());
      if (nisn) seenNisn.add(nisn.toLowerCase());
      validRows.push({
        nis,
        nisn,
        name,
        gender: gender!,
        birthDate,
        classroomId,
        guardianName,
        guardianPhone,
        guardianRelation: parseRelation(guardianRelRaw),
      });
    }

    if (dryRun || validRows.length === 0) {
      return {
        dryRun,
        totalRows: rows.length,
        validCount: validRows.length,
        importedCount: 0,
        errors,
      };
    }

    const today = parseYmd(todayIn(school?.timezone ?? 'Asia/Jakarta'));
    await this.prisma.$transaction(
      async (tx) => {
        await assertStudentQuota(tx, access.schoolId, validRows.length);
        for (const item of validRows) {
          const student = await tx.student.create({
            data: {
              schoolId: access.schoolId,
              nis: item.nis,
              nisn: item.nisn,
              name: item.name,
              gender: item.gender,
              birthDate: item.birthDate,
              status: 'ACTIVE',
            },
            select: { id: true },
          });

          if (item.classroomId && activeYear) {
            await tx.enrollment.create({
              data: {
                schoolId: access.schoolId,
                studentId: student.id,
                academicYearId: activeYear.id,
                classroomId: item.classroomId,
                startDate: today,
                status: 'ACTIVE',
              },
            });
          }

          if (item.guardianName) {
            const guardian = await tx.guardian.create({
              data: {
                schoolId: access.schoolId,
                name: item.guardianName,
                phone: item.guardianPhone,
              },
              select: { id: true },
            });
            await tx.studentGuardian.create({
              data: {
                schoolId: access.schoolId,
                studentId: student.id,
                guardianId: guardian.id,
                relation: item.guardianRelation,
              },
            });
          }
        }

        await this.audit.logAccess(tx, access, {
          action: 'core.student.import',
          entity: 'student',
          entityId: access.schoolId,
          after: { importedCount: validRows.length, errorCount: errors.length },
        });
      },
      { timeout: 60_000 },
    );

    return {
      dryRun: false,
      totalRows: rows.length,
      validCount: validRows.length,
      importedCount: validRows.length,
      errors,
    };
  }
}
