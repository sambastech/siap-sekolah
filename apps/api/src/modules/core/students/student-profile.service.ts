import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { studentScopeWhere } from '../../../common/scope/student-scope.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { ListStudentsQueryDto } from './dto/student.dto.js';
import {
  PROFILE_FIELDS,
  studentProfileSchema,
  type StudentProfileData,
} from './student-profile.schema.js';

const EMPTY = Object.fromEntries(PROFILE_FIELDS.map((k) => [k, null])) as StudentProfileData;

const DAPODIK_COLUMNS: [string, string, number][] = [
  ['nama', 'Nama', 28],
  ['nipd', 'NIPD', 14],
  ['jk', 'JK', 5],
  ['nisn', 'NISN', 14],
  ['tempat_lahir', 'Tempat Lahir', 16],
  ['tanggal_lahir', 'Tanggal Lahir', 13],
  ['nik', 'NIK', 19],
  ['agama', 'Agama', 12],
  ['alamat', 'Alamat', 30],
  ['rt', 'RT', 5],
  ['rw', 'RW', 5],
  ['dusun', 'Dusun', 14],
  ['kelurahan', 'Kelurahan', 16],
  ['kecamatan', 'Kecamatan', 16],
  ['kabupaten', 'Kabupaten/Kota', 16],
  ['provinsi', 'Provinsi', 16],
  ['kode_pos', 'Kode Pos', 9],
  ['jenis_tinggal', 'Jenis Tinggal', 14],
  ['transportasi', 'Alat Transportasi', 14],
  ['hp', 'HP', 15],
  ['no_kk', 'No KK', 19],
  ['anak_ke', 'Anak ke-berapa', 8],
  ['jml_saudara', 'Jml. Saudara Kandung', 8],
  ['tinggi', 'Tinggi Badan', 8],
  ['berat', 'Berat Badan', 8],
  ['kip', 'No KIP', 14],
  ['sekolah_asal', 'Sekolah Asal', 22],
  ['rombel', 'Rombel Saat Ini', 12],
  ['ayah_nama', 'Nama Ayah', 22],
  ['ayah_nik', 'NIK Ayah', 19],
  ['ayah_pendidikan', 'Jenjang Pendidikan Ayah', 12],
  ['ayah_pekerjaan', 'Pekerjaan Ayah', 16],
  ['ayah_penghasilan', 'Penghasilan Ayah', 16],
  ['ibu_nama', 'Nama Ibu', 22],
  ['ibu_nik', 'NIK Ibu', 19],
  ['ibu_pendidikan', 'Jenjang Pendidikan Ibu', 12],
  ['ibu_pekerjaan', 'Pekerjaan Ibu', 16],
  ['ibu_penghasilan', 'Penghasilan Ibu', 16],
];

@Injectable()
export class StudentProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async student(access: Access, id: string) {
    const found = await this.prisma.student.findFirst({
      where: { id, schoolId: access.schoolId, ...studentScopeWhere(access, 'core.student.read') },
      select: { id: true },
    });
    if (!found) throw new NotFoundException('Siswa tidak ditemukan');
  }

  private pick(row: Record<string, unknown> | null): StudentProfileData {
    if (!row) return { ...EMPTY };
    return Object.fromEntries(PROFILE_FIELDS.map((k) => [k, row[k] ?? null])) as StudentProfileData;
  }

  async get(access: Access, id: string) {
    await this.student(access, id);
    const row = await this.prisma.studentProfile.findUnique({ where: { studentId: id } });
    const data = this.pick(row);
    const filled = PROFILE_FIELDS.filter((k) => data[k] !== null).length;
    return { ...data, completeness: Math.round((filled / PROFILE_FIELDS.length) * 100) };
  }

  async update(access: Access, id: string, body: unknown) {
    await this.student(access, id);
    const parsed = studentProfileSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Data siswa tidak valid',
        details: parsed.error.issues.map((i) => ({
          field: i.path.join('.'),
          messages: [i.message],
        })),
      });
    }
    const data = parsed.data;
    const before = await this.prisma.studentProfile.findUnique({ where: { studentId: id } });
    await this.prisma.$transaction(async (tx) => {
      await tx.studentProfile.upsert({
        where: { studentId: id },
        create: { ...data, studentId: id, schoolId: access.schoolId },
        update: data,
      });
      await this.audit.logAccess(tx, access, {
        action: 'core.student.profile',
        entity: 'student',
        entityId: id,
        before: before ? this.pick(before) : null,
        after: data,
      });
    });
    return this.get(access, id);
  }

  async exportDapodik(access: Access, q: ListStudentsQueryDto): Promise<Buffer> {
    const where: Prisma.StudentWhereInput = {
      schoolId: access.schoolId,
      ...(q.status ? { status: q.status } : { status: 'ACTIVE' }),
      ...(q.classroomId
        ? { enrollments: { some: { classroomId: q.classroomId, status: 'ACTIVE' } } }
        : {}),
      AND: [studentScopeWhere(access, 'core.student.read')],
    };
    const students = await this.prisma.student.findMany({
      where,
      select: {
        name: true,
        nis: true,
        nisn: true,
        gender: true,
        birthDate: true,
        profile: true,
        enrollments: {
          where: { status: 'ACTIVE' },
          select: { classroom: { select: { name: true } } },
          orderBy: { startDate: 'desc' },
          take: 1,
        },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      take: 5000,
    });
    const rows = students.map((s) => {
      const p = this.pick(s.profile);
      return {
        nama: s.name,
        nipd: s.nis,
        jk: s.gender === 'MALE' ? 'L' : 'P',
        nisn: s.nisn,
        tempat_lahir: p.birthPlace,
        tanggal_lahir: s.birthDate ? s.birthDate.toISOString().slice(0, 10) : null,
        nik: p.nik,
        agama: p.religion,
        alamat: p.address,
        rt: p.rt,
        rw: p.rw,
        dusun: p.hamlet,
        kelurahan: p.village,
        kecamatan: p.district,
        kabupaten: p.regency,
        provinsi: p.province,
        kode_pos: p.postalCode,
        jenis_tinggal: p.livingWith,
        transportasi: p.transport,
        hp: p.phone,
        no_kk: p.familyCardNo,
        anak_ke: p.childOrder,
        jml_saudara: p.siblings,
        tinggi: p.heightCm,
        berat: p.weightKg,
        kip: p.kipNumber,
        sekolah_asal: p.previousSchool,
        rombel: s.enrollments[0]?.classroom.name ?? null,
        ayah_nama: p.fatherName,
        ayah_nik: p.fatherNik,
        ayah_pendidikan: p.fatherEducation,
        ayah_pekerjaan: p.fatherJob,
        ayah_penghasilan: p.fatherIncome,
        ibu_nama: p.motherName,
        ibu_nik: p.motherNik,
        ibu_pendidikan: p.motherEducation,
        ibu_pekerjaan: p.motherJob,
        ibu_penghasilan: p.motherIncome,
      };
    });
    return buildWorkbookBuffer([
      {
        name: 'Data Peserta Didik',
        columns: DAPODIK_COLUMNS.map(([key, header, width]) => ({ key, header, width })),
        rows,
      },
    ]);
  }
}
