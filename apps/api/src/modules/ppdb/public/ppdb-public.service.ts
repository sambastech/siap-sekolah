import { timingSafeEqual } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { setCurrentSchoolId } from '../../../common/request-context/request-context.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { LetterheadService } from '../../system/letterhead/letterhead.service.js';
import { parseWebsiteConfig } from '../../blog/website/website-config.js';
import {
  toDocumentViews,
  type PublicPpdbDocumentView,
  type UploadedPpdbFile,
} from '../shared/ppdb-documents.util.js';
import { CreatePpdbApplicantDto } from '../applicants/dto/ppdb-applicant.dto.js';
import { PpdbApplicantsService } from '../applicants/ppdb-applicants.service.js';
import { PpdbDocumentsService } from '../applicants/ppdb-documents.service.js';
import { CheckPpdbStatusDto } from './dto/ppdb-public.dto.js';

function accessCodeMatches(expected: string, given: unknown): boolean {
  if (typeof given !== 'string') return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given.trim().toUpperCase());
  return a.length === b.length && timingSafeEqual(a, b);
}

@Injectable()
export class PpdbPublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly applicants: PpdbApplicantsService,
    private readonly documents: PpdbDocumentsService,
    private readonly letterhead: LetterheadService,
  ) {}

  private async requirePublicPpdbSchool(schoolSlug: string) {
    const school = await this.prisma.school.findUnique({
      where: { slug: schoolSlug, status: 'ACTIVE' },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        primaryColor: true,
        accentColor: true,
        timezone: true,
        institutionType: true,
      },
    });
    if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
    setCurrentSchoolId(school.id);

    const now = new Date();
    const [sub, mod] = await Promise.all([
      this.prisma.schoolSubscription.findFirst({
        where: {
          schoolId: school.id,
          moduleKey: 'ppdb',
          status: 'ACTIVE',
          startsAt: { lte: now },
          OR: [{ endsAt: null }, { endsAt: { gt: now } }],
        },
        select: { id: true },
      }),
      this.prisma.schoolModule.findUnique({
        where: { schoolId_moduleKey: { schoolId: school.id, moduleKey: 'ppdb' } },
        select: { enabled: true },
      }),
    ]);

    if (!sub || !mod?.enabled) {
      throw new NotFoundException('Layanan SPMB belum diaktifkan untuk sekolah ini');
    }

    return school;
  }

  async getPublicInfo(schoolSlug: string) {
    const school = await this.requirePublicPpdbSchool(schoolSlug);
    const [periods, majors, blogMod, activeYear, letterhead] = await Promise.all([
      this.prisma.ppdbPeriod.findMany({
        where: { schoolId: school.id, status: 'OPEN', isPublicOpen: true },
        orderBy: { registrationStart: 'asc' },
        include: {
          academicYear: { select: { name: true } },
          tracks: {
            orderBy: { name: 'asc' },
            include: { _count: { select: { applicants: true } } },
          },
        },
      }),
      this.prisma.major.findMany({
        where: { schoolId: school.id },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.schoolModule.findUnique({
        where: { schoolId_moduleKey: { schoolId: school.id, moduleKey: 'blog' } },
        select: { config: true },
      }),
      this.prisma.academicYear.findFirst({
        where: { schoolId: school.id, isActive: true },
        select: { name: true },
      }),
      this.letterhead.resolved(school.id),
    ]);

    return {
      school,
      letterhead,
      website: parseWebsiteConfig(blogMod?.config),
      activeAcademicYear: activeYear?.name ?? null,
      majors,
      periods: periods.map((p) => ({
        id: p.id,
        name: p.name,
        academicYearName: p.academicYear.name,
        description: p.description,
        registrationStart: p.registrationStart.toISOString().slice(0, 10),
        registrationEnd: p.registrationEnd.toISOString().slice(0, 10),
        announcementDate: p.announcementDate ? p.announcementDate.toISOString().slice(0, 10) : null,
        requirements: Array.isArray(p.requirements) ? (p.requirements as string[]) : [],
        tracks: p.tracks.map((t) => ({
          id: t.id,
          name: t.name,
          quota: t.quota,
          registeredCount: t._count.applicants,
          description: t.description,
        })),
      })),
    };
  }

  async submitPublicApplication(schoolSlug: string, dto: CreatePpdbApplicantDto) {
    const school = await this.requirePublicPpdbSchool(schoolSlug);
    const period = await this.prisma.ppdbPeriod.findFirst({
      where: {
        id: dto.periodId,
        schoolId: school.id,
        status: 'OPEN',
        isPublicOpen: true,
      },
      select: { id: true },
    });
    if (!period) {
      throw new BadRequestException('Gelombang SPMB yang dipilih sedang tidak dibuka');
    }

    const created = await this.applicants.createApplicantRecord(school.id, dto);
    return {
      schoolName: school.name,
      registrationNo: created.registrationNo,
      accessCode: created.accessCode,
      fullName: created.fullName,
      periodName: created.period.name,
      trackName: created.track?.name ?? null,
      majorName: created.major?.name ?? null,
      submittedAt: created.submittedAt.toISOString(),
    };
  }

  async checkPublicStatus(schoolSlug: string, dto: CheckPpdbStatusDto) {
    const school = await this.requirePublicPpdbSchool(schoolSlug);
    const applicant = await this.prisma.ppdbApplicant.findUnique({
      where: {
        schoolId_registrationNo: {
          schoolId: school.id,
          registrationNo: dto.registrationNo.toUpperCase(),
        },
      },
      include: {
        period: { select: { name: true, announcementDate: true } },
        track: { select: { name: true } },
        major: { select: { name: true, code: true } },
      },
    });

    if (!applicant || applicant.accessCode !== dto.accessCode.toUpperCase()) {
      throw new NotFoundException('Nomor pendaftaran atau kode akses tidak cocok');
    }

    return {
      schoolName: school.name,
      registrationNo: applicant.registrationNo,
      fullName: applicant.fullName,
      nisn: applicant.nisn,
      gender: applicant.gender,
      previousSchool: applicant.previousSchool,
      guardianName: applicant.guardianName,
      periodName: applicant.period.name,
      announcementDate: applicant.period.announcementDate
        ? applicant.period.announcementDate.toISOString().slice(0, 10)
        : null,
      trackName: applicant.track?.name ?? null,
      majorName: applicant.major?.name ?? null,
      status: applicant.status,
      statusNote: applicant.statusNote,
      score: applicant.score ? applicant.score.toString() : null,
      documents: toDocumentViews(applicant.documents),
      submittedAt: applicant.submittedAt.toISOString(),
    };
  }

  async uploadPublicDocument(
    schoolSlug: string,
    registrationNo: string,
    accessCode: string,
    rawDocType: string | undefined,
    file: UploadedPpdbFile | undefined,
  ): Promise<PublicPpdbDocumentView> {
    const school = await this.requirePublicPpdbSchool(schoolSlug);
    const applicant = await this.prisma.ppdbApplicant.findUnique({
      where: {
        schoolId_registrationNo: {
          schoolId: school.id,
          registrationNo: registrationNo.trim().toUpperCase(),
        },
      },
      select: { id: true, accessCode: true, documents: true },
    });
    if (!applicant || !accessCodeMatches(applicant.accessCode, accessCode)) {
      throw new NotFoundException('Nomor pendaftaran atau kode akses tidak cocok');
    }
    return this.documents.attachDocument(
      school.id,
      applicant.id,
      applicant.documents,
      rawDocType,
      file,
    );
  }

  async downloadPublicDocument(
    schoolSlug: string,
    registrationNo: string,
    docId: string,
    accessCode: string,
  ): Promise<{ buffer: Buffer; mimeType: string; originalName: string }> {
    const school = await this.requirePublicPpdbSchool(schoolSlug);
    const applicant = await this.prisma.ppdbApplicant.findUnique({
      where: {
        schoolId_registrationNo: {
          schoolId: school.id,
          registrationNo: registrationNo.trim().toUpperCase(),
        },
      },
      select: { id: true, accessCode: true, documents: true },
    });
    if (!applicant || !accessCodeMatches(applicant.accessCode, accessCode)) {
      throw new NotFoundException('Nomor pendaftaran atau kode akses tidak cocok');
    }
    return this.documents.readApplicantDocument(
      school.id,
      applicant.id,
      applicant.documents,
      docId,
    );
  }
}
