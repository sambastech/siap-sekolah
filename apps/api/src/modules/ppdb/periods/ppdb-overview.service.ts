import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { effectiveQuotas } from './spmb-presets.js';

type ApplicantStatusKey =
  | 'SUBMITTED'
  | 'REVISION_NEEDED'
  | 'VERIFIED'
  | 'ACCEPTED'
  | 'WAITLIST'
  | 'REJECTED'
  | 'ENROLLED'
  | 'WITHDRAWN';

function createEmptyStatusCounts(): Record<ApplicantStatusKey, number> {
  return {
    SUBMITTED: 0,
    REVISION_NEEDED: 0,
    VERIFIED: 0,
    ACCEPTED: 0,
    WAITLIST: 0,
    REJECTED: 0,
    ENROLLED: 0,
    WITHDRAWN: 0,
  };
}

@Injectable()
export class PpdbOverviewService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(access: Access) {
    const schoolId = access.schoolId;
    const [periods, majors, groupedPeriodStatuses, groupedMajorStatuses, accepted] =
      await Promise.all([
        this.prisma.ppdbPeriod.findMany({
          where: { schoolId },
          orderBy: [{ createdAt: 'desc' }],
          include: {
            academicYear: { select: { id: true, name: true } },
            tracks: {
              orderBy: { name: 'asc' },
              include: { _count: { select: { applicants: true } } },
            },
            _count: { select: { applicants: true } },
          },
        }),
        this.prisma.major.findMany({
          where: { schoolId },
          orderBy: { name: 'asc' },
          select: { id: true, code: true, name: true },
        }),
        this.prisma.ppdbApplicant.groupBy({
          by: ['periodId', 'status'],
          where: { schoolId },
          _count: { id: true },
        }),
        this.prisma.ppdbApplicant.groupBy({
          by: ['majorId', 'status'],
          where: { schoolId },
          _count: { id: true },
        }),
        this.prisma.ppdbApplicant.groupBy({
          by: ['trackId'],
          where: { schoolId, status: { in: ['ACCEPTED', 'ENROLLED'] }, trackId: { not: null } },
          _count: { id: true },
        }),
      ]);
    const acceptedByTrack = new Map(accepted.map((a) => [a.trackId!, a._count.id]));

    const statusCounts = createEmptyStatusCounts();
    const periodStatusMap = new Map<string, Record<ApplicantStatusKey, number>>();
    let totalApplicants = 0;

    for (const row of groupedPeriodStatuses) {
      const key = row.status;
      const count = row._count.id;
      statusCounts[key] = (statusCounts[key] ?? 0) + count;
      totalApplicants += count;

      let pCounts = periodStatusMap.get(row.periodId);
      if (!pCounts) {
        pCounts = createEmptyStatusCounts();
        periodStatusMap.set(row.periodId, pCounts);
      }
      pCounts[key] = (pCounts[key] ?? 0) + count;
    }

    const majorMap = new Map<
      string,
      {
        majorId: string | null;
        majorCode: string | null;
        majorName: string;
        total: number;
        statusCounts: Record<ApplicantStatusKey, number>;
      }
    >();

    for (const m of majors) {
      majorMap.set(m.id, {
        majorId: m.id,
        majorCode: m.code,
        majorName: m.name,
        total: 0,
        statusCounts: createEmptyStatusCounts(),
      });
    }

    for (const row of groupedMajorStatuses) {
      const mapKey = row.majorId ?? '__UNASSIGNED__';
      let entry = majorMap.get(mapKey);
      if (!entry) {
        entry = {
          majorId: null,
          majorCode: null,
          majorName: 'Tanpa Pilihan',
          total: 0,
          statusCounts: createEmptyStatusCounts(),
        };
        majorMap.set(mapKey, entry);
      }
      const statusKey = row.status;
      const count = row._count.id;
      entry.statusCounts[statusKey] = (entry.statusCounts[statusKey] ?? 0) + count;
      entry.total += count;
    }

    const majorStats = Array.from(majorMap.values()).sort((a, b) => {
      if (a.majorId === null && b.majorId !== null) return 1;
      if (a.majorId !== null && b.majorId === null) return -1;
      if (b.total !== a.total) return b.total - a.total;
      return a.majorName.localeCompare(b.majorName, 'id');
    });

    return {
      totalPeriods: periods.length,
      openPeriods: periods.filter((p) => p.status === 'OPEN').length,
      totalApplicants,
      submittedCount: statusCounts.SUBMITTED + statusCounts.REVISION_NEEDED,
      verifiedCount: statusCounts.VERIFIED,
      acceptedCount: statusCounts.ACCEPTED,
      enrolledCount: statusCounts.ENROLLED,
      statusCounts,
      majorStats,
      periods: periods.map((p) => ({
        id: p.id,
        name: p.name,
        academicYearId: p.academicYearId,
        academicYearName: p.academicYear.name,
        description: p.description,
        registrationStart: p.registrationStart.toISOString().slice(0, 10),
        registrationEnd: p.registrationEnd.toISOString().slice(0, 10),
        announcementDate: p.announcementDate ? p.announcementDate.toISOString().slice(0, 10) : null,
        status: p.status,
        isPublicOpen: p.isPublicOpen,
        requirements: Array.isArray(p.requirements) ? (p.requirements as string[]) : [],
        applicantCount: p._count.applicants,
        statusCounts: periodStatusMap.get(p.id) ?? createEmptyStatusCounts(),
        capacity: p.capacity,
        tracks: effectiveQuotas(
          p.tracks.map((t) => ({
            id: t.id,
            name: t.name,
            kind: t.kind,
            quota: t.quota,
            description: t.description,
            applicantCount: t._count.applicants,
            acceptedCount: acceptedByTrack.get(t.id) ?? 0,
          })),
          p.registrationEnd.getTime() < Date.now() - 86_400_000 || p.status !== 'OPEN',
        ),
      })),
    };
  }
}
