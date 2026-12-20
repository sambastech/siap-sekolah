import { Injectable } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import {
  assertClassroom,
  classStudents,
  num,
  requireClassroomTerm,
  scoreAverage,
} from '../shared/academic-shared.js';

const round2 = (n: number) => Math.round(n * 100) / 100;
const mean = (list: number[]) =>
  list.length ? round2(list.reduce((a, b) => a + b, 0) / list.length) : null;

@Injectable()
export class AcademicLedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async ledger(access: Access, classroomId: string, termId: string) {
    assertClassroom(access, 'academic.report_card.read', classroomId);
    const schoolId = access.schoolId;
    const { classroom, term } = await requireClassroomTerm(
      this.prisma,
      schoolId,
      classroomId,
      termId,
    );
    const [school, students, classSubjects, grades] = await Promise.all([
      this.prisma.school.findUniqueOrThrow({ where: { id: schoolId }, select: { name: true } }),
      classStudents(this.prisma, schoolId, classroomId),
      this.prisma.academicClassSubject.findMany({
        where: { schoolId, classroomId },
        include: { subject: { select: { code: true, name: true, sortOrder: true } } },
      }),
      this.prisma.academicGrade.findMany({
        where: { schoolId, termId, classSubject: { classroomId } },
        select: { studentId: true, classSubjectId: true, knowledge: true, skill: true },
      }),
    ]);
    const subjects = classSubjects
      .sort(
        (a, b) =>
          a.subject.sortOrder - b.subject.sortOrder || a.subject.name.localeCompare(b.subject.name),
      )
      .map((cs) => ({ id: cs.id, code: cs.subject.code, name: cs.subject.name, kkm: cs.kkm }));
    const score = new Map<string, number | null>();
    for (const g of grades) {
      score.set(`${g.studentId}:${g.classSubjectId}`, scoreAverage(num(g.knowledge), num(g.skill)));
    }
    const rows = students.map((s) => {
      const scores = subjects.map((sub) => score.get(`${s.id}:${sub.id}`) ?? null);
      const filled = scores.filter((v): v is number => v !== null);
      return {
        student: { id: s.id, nis: s.nis, name: s.name },
        scores,
        total: filled.length ? round2(filled.reduce((a, b) => a + b, 0)) : null,
        average: mean(filled),
        belowKkm: scores.filter((v, i) => v !== null && v < subjects[i].kkm).length,
        rank: null as number | null,
      };
    });
    const ranked = rows
      .filter((r) => r.average !== null)
      .sort((a, b) => (b.average ?? 0) - (a.average ?? 0));
    ranked.forEach((r, i) => {
      const prev = ranked[i - 1];
      r.rank = prev && prev.average === r.average ? prev.rank : i + 1;
    });
    return {
      school,
      classroom: { id: classroom.id, name: classroom.name },
      homeroomTeacher: classroom.homeroomTeacher,
      term: { id: term.id, name: term.name, academicYear: term.academicYear.name },
      subjects,
      subjectAverages: subjects.map((_, i) =>
        mean(rows.map((r) => r.scores[i]).filter((v): v is number => v !== null)),
      ),
      rows,
    };
  }

  async excel(access: Access, classroomId: string, termId: string) {
    const l = await this.ledger(access, classroomId, termId);
    const buffer = await buildWorkbookBuffer([
      {
        name: 'Leger Nilai',
        columns: [
          { header: 'No', key: 'no', width: 6 },
          { header: 'NIS', key: 'nis', width: 14 },
          { header: 'Nama Siswa', key: 'name', width: 28 },
          ...l.subjects.map((s, i) => ({ header: s.code, key: `s${i}`, width: 9 })),
          { header: 'Jumlah', key: 'total', width: 10 },
          { header: 'Rata-rata', key: 'average', width: 11 },
          { header: 'Di bawah KKM', key: 'below', width: 14 },
          { header: 'Peringkat', key: 'rank', width: 11 },
        ],
        rows: [
          ...l.rows.map((r, idx) => ({
            no: idx + 1,
            nis: r.student.nis,
            name: r.student.name,
            ...Object.fromEntries(r.scores.map((v, i) => [`s${i}`, v ?? ''])),
            total: r.total ?? '',
            average: r.average ?? '',
            below: r.belowKkm,
            rank: r.rank ?? '',
          })),
          {
            name: 'Rata-rata kelas',
            ...Object.fromEntries(l.subjectAverages.map((v, i) => [`s${i}`, v ?? ''])),
          },
        ],
      },
      {
        name: 'Mapel',
        columns: [
          { header: 'Kode', key: 'code', width: 12 },
          { header: 'Mata Pelajaran', key: 'name', width: 32 },
          { header: 'KKM', key: 'kkm', width: 8 },
        ],
        rows: l.subjects.map((s) => ({ code: s.code, name: s.name, kkm: s.kkm })),
      },
    ]);
    const slug = `${l.classroom.name}-${l.term.name}`.replace(/[^A-Za-z0-9-]/g, '');
    return { buffer, filename: `leger-nilai-${slug || 'kelas'}.xlsx` };
  }
}
