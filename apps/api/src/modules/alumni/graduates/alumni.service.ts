import { Injectable } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import {
  ACTIVITY_LABEL,
  finalEnrollment,
  graduatedIn,
  graduation,
  tracerView,
} from '../shared/alumni-shared.js';
import {
  ALUMNI_ACTIVITIES,
  type ListAlumniQueryDto,
  type SaveTracerDto,
} from './dto/alumni.dto.js';

const select = {
  id: true,
  nis: true,
  nisn: true,
  name: true,
  enrollments: finalEnrollment,
  alumniTracer: true,
} satisfies Prisma.StudentSelect;

type Row = Prisma.StudentGetPayload<{ select: typeof select }>;

function rowView(r: Row) {
  return {
    id: r.id,
    nis: r.nis,
    nisn: r.nisn,
    name: r.name,
    ...graduation(r.enrollments),
    tracer: tracerView(r.alumniTracer),
  };
}

@Injectable()
export class AlumniService {
  constructor(private readonly prisma: PrismaService) {}

  private where(schoolId: string, q: Omit<ListAlumniQueryDto, 'page' | 'pageSize'>) {
    const search = q.search?.trim();
    const base: Prisma.StudentWhereInput = q.year
      ? graduatedIn(q.year, q.majorId)
      : {
          status: 'GRADUATED',
          ...(q.majorId ? { enrollments: { some: { classroom: { majorId: q.majorId } } } } : {}),
        };
    return {
      ...base,
      schoolId,
      ...(q.activity === 'NONE'
        ? { alumniTracer: { is: null } }
        : q.activity
          ? { alumniTracer: { is: { activity: q.activity } } }
          : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { nis: { contains: search, mode: 'insensitive' } },
              { nisn: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    } satisfies Prisma.StudentWhereInput;
  }

  async options(access: Access) {
    const [years, majors] = await Promise.all([
      this.prisma.academicYear.findMany({
        where: {
          schoolId: access.schoolId,
          enrollments: { some: { student: { status: 'GRADUATED' } } },
        },
        select: { endDate: true },
        orderBy: { endDate: 'desc' },
      }),
      this.prisma.major.findMany({
        where: { schoolId: access.schoolId },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);
    return {
      years: [...new Set(years.map((y) => y.endDate.getUTCFullYear()))],
      majors,
    };
  }

  async list(access: Access, q: ListAlumniQueryDto) {
    const where = this.where(access.schoolId, q);
    const [rows, total] = await Promise.all([
      this.prisma.student.findMany({
        where,
        select,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.student.count({ where }),
    ]);
    return paginated(rows.map(rowView), total, q);
  }

  async recap(access: Access, year: number) {
    const rows = await this.prisma.student.findMany({
      where: { ...graduatedIn(year), schoolId: access.schoolId },
      select: {
        enrollments: finalEnrollment,
        alumniTracer: { select: { activity: true, relevant: true } },
      },
    });
    const empty = () => ({
      total: 0,
      filled: 0,
      relevant: 0,
      counts: Object.fromEntries(ALUMNI_ACTIVITIES.map((a) => [a, 0])) as Record<string, number>,
    });
    const groups = new Map<string, { major: string } & ReturnType<typeof empty>>();
    const all = empty();
    for (const r of rows) {
      const major = graduation(r.enrollments).major?.name ?? 'Tanpa jurusan';
      const g = groups.get(major) ?? { major, ...empty() };
      for (const target of [g, all]) {
        target.total += 1;
        if (r.alumniTracer) {
          target.filled += 1;
          target.counts[r.alumniTracer.activity] += 1;
          if (r.alumniTracer.relevant) target.relevant += 1;
        }
      }
      groups.set(major, g);
    }
    return {
      year,
      rows: [...groups.values()].sort((a, b) => a.major.localeCompare(b.major)),
      total: all,
    };
  }

  async exportExcel(access: Access, q: Omit<ListAlumniQueryDto, 'page' | 'pageSize'>) {
    const rows = await this.prisma.student.findMany({
      where: this.where(access.schoolId, q),
      select,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      take: 10000,
    });
    return buildWorkbookBuffer([
      {
        name: 'Tracer Study',
        columns: [
          { key: 'nis', header: 'NIS', width: 14 },
          { key: 'nisn', header: 'NISN', width: 14 },
          { key: 'name', header: 'Nama', width: 30 },
          { key: 'year', header: 'Tahun lulus', width: 12 },
          { key: 'major', header: 'Jurusan', width: 24 },
          { key: 'classroom', header: 'Kelas terakhir', width: 16 },
          { key: 'activity', header: 'Kegiatan', width: 26 },
          { key: 'institution', header: 'Tempat kerja/kampus/usaha', width: 30 },
          { key: 'position', header: 'Jabatan/prodi/bidang', width: 24 },
          { key: 'relevant', header: 'Sesuai jurusan', width: 14 },
          { key: 'phone', header: 'No. HP', width: 16 },
          { key: 'email', header: 'Email', width: 26 },
          { key: 'updated', header: 'Diperbarui', width: 14 },
        ],
        rows: rows.map((r) => {
          const v = rowView(r);
          const t = v.tracer;
          return {
            nis: v.nis,
            nisn: v.nisn,
            name: v.name,
            year: v.graduationYear,
            major: v.major?.name ?? '',
            classroom: v.classroomName ?? '',
            activity: t ? ACTIVITY_LABEL[t.activity] : 'Belum mengisi',
            institution: t?.institution ?? '',
            position: t?.position ?? '',
            relevant: t?.relevant == null ? '' : t.relevant ? 'Ya' : 'Tidak',
            phone: t?.phone ?? '',
            email: t?.email ?? '',
            updated: t ? t.updatedAt.slice(0, 10) : '',
          };
        }),
      },
    ]);
  }

  async portalTracer(schoolId: string, studentId: string) {
    const student = await this.prisma.student.findFirstOrThrow({
      where: { id: studentId, schoolId },
      select,
    });
    return rowView(student);
  }

  async portalSaveTracer(schoolId: string, studentId: string, dto: SaveTracerDto) {
    const data = {
      activity: dto.activity,
      institution: dto.institution || null,
      position: dto.position || null,
      relevant: dto.relevant ?? null,
      phone: dto.phone || null,
      email: dto.email || null,
      note: dto.note || null,
    };
    await this.prisma.alumniTracer.upsert({
      where: { studentId },
      create: { ...data, schoolId, studentId },
      update: data,
    });
    return this.portalTracer(schoolId, studentId);
  }
}
