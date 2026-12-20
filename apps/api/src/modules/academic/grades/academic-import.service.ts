import { Injectable } from '@nestjs/common';
import {
  buildImportTemplate,
  cell,
  lowerKey,
  parseIntCell,
  runExcelImport,
  type ExcelImportResult,
} from '../../../common/excel/excel-import.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { GradesService, type GradeInput } from './grades.service.js';

interface SubjectRow {
  code: string;
  name: string;
  group: string | null;
  kkm: number;
  sortOrder: number;
}

function score(raw: string, label: string, errs: string[]): number | null {
  if (!raw) return null;
  const n = Number(raw.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 100) {
    errs.push(`${label} harus angka 0–100`);
    return null;
  }
  return Math.round(n * 100) / 100;
}

@Injectable()
export class AcademicImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly grades: GradesService,
  ) {}

  subjectTemplate(): Promise<Buffer> {
    return buildImportTemplate(
      'Mapel',
      [
        { header: 'kode', key: 'kode', width: 12 },
        { header: 'nama', key: 'nama', width: 32 },
        { header: 'kelompok', key: 'kelompok', width: 22 },
        { header: 'kkm', key: 'kkm' },
        { header: 'urutan', key: 'urutan' },
      ],
      [
        { kode: 'MTK', nama: 'Matematika', kelompok: 'Umum', kkm: 75, urutan: 1 },
        { kode: 'BIND', nama: 'Bahasa Indonesia', kelompok: 'Umum', kkm: 75, urutan: 2 },
      ],
    );
  }

  async importSubjects(access: Access, buffer: Buffer, dryRun: boolean) {
    const existing = await this.prisma.academicSubject.findMany({
      where: { schoolId: access.schoolId },
      select: { code: true },
    });
    const taken = new Set(existing.map((s) => lowerKey(s.code)));
    const seen = new Set<string>();
    return runExcelImport<SubjectRow>({
      buffer,
      dryRun,
      parse: (v) => {
        const errs: string[] = [];
        const code = cell(v, 'kode', 'code').toUpperCase();
        const name = cell(v, 'nama', 'nama_mapel', 'name');
        const group = cell(v, 'kelompok', 'group');
        if (!code) errs.push('Kode wajib diisi');
        else if (code.length > 20) errs.push('Kode maksimal 20 karakter');
        else if (taken.has(lowerKey(code))) errs.push(`Kode "${code}" sudah terdaftar`);
        else if (seen.has(lowerKey(code))) errs.push(`Kode "${code}" duplikat di dalam file`);
        if (!name) errs.push('Nama mapel wajib diisi');
        else if (name.length > 100) errs.push('Nama maksimal 100 karakter');
        if (group.length > 60) errs.push('Kelompok maksimal 60 karakter');
        const kkmRaw = cell(v, 'kkm');
        const kkm = kkmRaw ? parseIntCell(kkmRaw, 0, 100) : 75;
        if (kkm === null) errs.push('KKM harus bilangan bulat 0–100');
        const orderRaw = cell(v, 'urutan', 'sort_order');
        const sortOrder = orderRaw ? parseIntCell(orderRaw, 0, 999) : 0;
        if (sortOrder === null) errs.push('Urutan harus bilangan bulat 0–999');
        if (errs.length) return { errors: errs };
        seen.add(lowerKey(code));
        return {
          value: { code, name, group: group || null, kkm: kkm ?? 75, sortOrder: sortOrder ?? 0 },
        };
      },
      persist: async (rows) => {
        await this.prisma.$transaction(async (tx) => {
          await tx.academicSubject.createMany({
            data: rows.map((r) => ({ schoolId: access.schoolId, ...r })),
          });
          await this.audit.logAccess(tx, access, {
            action: 'academic.subject.import',
            entity: 'academic_subject',
            entityId: access.schoolId,
            after: { importedCount: rows.length },
          });
        });
      },
    });
  }

  async gradeTemplate(access: Access, classSubjectId: string, termId: string) {
    const ctx = await this.grades.editableContext(access, classSubjectId, termId);
    const byStudent = new Map(ctx.grades.map((g) => [g.studentId, g]));
    const buffer = await buildImportTemplate(
      'Nilai',
      [
        { header: 'nis', key: 'nis', width: 14 },
        { header: 'nama', key: 'nama', width: 30 },
        { header: 'pengetahuan', key: 'pengetahuan', width: 14 },
        { header: 'keterampilan', key: 'keterampilan', width: 14 },
        { header: 'deskripsi', key: 'deskripsi', width: 48 },
      ],
      ctx.students.map((s) => {
        const g = byStudent.get(s.id);
        return {
          nis: s.nis,
          nama: s.name,
          pengetahuan: g?.knowledge === null || !g ? '' : Number(g.knowledge),
          keterampilan: g?.skill === null || !g ? '' : Number(g.skill),
          deskripsi: g?.description ?? '',
        };
      }),
    );
    const slug = `${ctx.cs.classroom.name}-${ctx.cs.subject.code}`.replace(/[^A-Za-z0-9-]/g, '');
    return { buffer, filename: `nilai-${slug || 'kelas'}.xlsx` };
  }

  async importGrades(
    access: Access,
    classSubjectId: string,
    termId: string,
    buffer: Buffer,
    dryRun: boolean,
  ): Promise<ExcelImportResult> {
    const ctx = await this.grades.editableContext(access, classSubjectId, termId);
    const byNis = new Map(ctx.students.map((s) => [lowerKey(s.nis), s]));
    const seen = new Set<string>();
    return runExcelImport<GradeInput>({
      buffer,
      dryRun,
      maxRows: 500,
      parse: (v) => {
        const errs: string[] = [];
        const nis = cell(v, 'nis');
        const knowledgeRaw = cell(v, 'pengetahuan', 'nilai_pengetahuan', 'knowledge');
        const skillRaw = cell(v, 'keterampilan', 'nilai_keterampilan', 'skill');
        const description = cell(v, 'deskripsi', 'description');
        if (!knowledgeRaw && !skillRaw && !description) return { skip: true };
        const student = nis ? byNis.get(lowerKey(nis)) : undefined;
        if (!nis) errs.push('NIS wajib diisi');
        else if (!student) errs.push(`NIS "${nis}" bukan siswa aktif di kelas ini`);
        else if (seen.has(student.id)) errs.push(`NIS "${nis}" duplikat di dalam file`);
        else if (ctx.locked.has(student.id)) errs.push('Rapor siswa ini sudah terbit');
        const knowledge = score(knowledgeRaw, 'Nilai pengetahuan', errs);
        const skill = score(skillRaw, 'Nilai keterampilan', errs);
        if (description.length > 500) errs.push('Deskripsi maksimal 500 karakter');
        if (errs.length || !student) return { errors: errs };
        seen.add(student.id);
        return {
          value: { studentId: student.id, knowledge, skill, description: description || null },
        };
      },
      persist: (rows) =>
        this.grades.writeGrades(access, ctx.cs.id, termId, rows, 'academic.grade.import'),
    });
  }
}
