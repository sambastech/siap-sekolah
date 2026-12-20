import { Injectable } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { DisciplineStudentsService } from '../records/discipline-students.service.js';
import type { ListStudentPointsQueryDto } from '../records/dto/discipline.dto.js';

const MAX_ROWS = 5000;

@Injectable()
export class DisciplineRecapService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly students: DisciplineStudentsService,
  ) {}

  async points(access: Access, q: ListStudentPointsQueryDto) {
    const [school, list] = await Promise.all([
      this.prisma.school.findUniqueOrThrow({
        where: { id: access.schoolId },
        select: { name: true },
      }),
      this.students.list(access, { ...q, page: 1, pageSize: MAX_ROWS }),
    ]);
    const rows = list.data;
    return {
      school,
      generatedAt: new Date().toISOString(),
      summary: {
        students: rows.length,
        withPoints: rows.filter((r) => r.points > 0).length,
        reachedThreshold: rows.filter((r) => r.threshold).length,
        totalPoints: rows.reduce((a, r) => a + r.points, 0),
      },
      rows,
    };
  }

  async excel(access: Access, q: ListStudentPointsQueryDto): Promise<Buffer> {
    const recap = await this.points(access, q);
    return buildWorkbookBuffer([
      {
        name: 'Rekap Poin',
        columns: [
          { header: 'No', key: 'no', width: 6 },
          { header: 'NIS', key: 'nis', width: 14 },
          { header: 'Nama Siswa', key: 'name', width: 28 },
          { header: 'Kelas', key: 'classroom', width: 14 },
          { header: 'Total Poin', key: 'points', width: 12 },
          { header: 'Batas Tercapai', key: 'threshold', width: 28 },
        ],
        rows: recap.rows.map((r, i) => ({
          no: i + 1,
          nis: r.nis,
          name: r.name,
          classroom: r.classroomName ?? '-',
          points: r.points,
          threshold: r.threshold ? `${r.threshold.label} (≥ ${r.threshold.points})` : '-',
        })),
      },
    ]);
  }
}
