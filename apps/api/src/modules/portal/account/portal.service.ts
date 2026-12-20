import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import argon2 from 'argon2';
import { resolveCustomDomainSchoolId } from '../../../common/http/request-host.js';
import { setCurrentSchoolId } from '../../../common/request-context/request-context.js';
import { env } from '../../../config/env.js';
import type { AttendanceStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { AccessService } from '../../access/permissions/access.service.js';
import type { ModuleKey } from '../../access/permissions/permissions.js';
import { AttendanceConfigService } from '../../attendance/settings/attendance-config.service.js';
import {
  eachDay,
  isoWeekday,
  monthRange,
  todayInZone,
  toYmd,
} from '../../attendance/shared/attendance-dates.js';
import { hashPassword, passwordPolicyError } from '../../auth/session/password.js';
import { generateSessionToken, hashSessionToken } from '../../auth/session/session-token.js';
import type { PortalChangePasswordDto, PortalLoginDto } from './dto/portal.dto.js';
import { PortalFinanceService } from '../finance/portal-finance.service.js';
import { PortalSavingsService } from '../finance/portal-savings.service.js';
import type { StudentSessionContext } from '../auth/portal-session.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const LOGIN_FAILED = 'NISN/NIS atau kata sandi salah';

let dummyHash: Promise<string> | undefined;
function getDummyHash(): Promise<string> {
  dummyHash ??= argon2.hash('dummy-portal-password-for-timing', { type: argon2.argon2id });
  return dummyHash;
}

export interface PortalProfileView {
  student: {
    id: string;
    nis: string;
    nisn: string | null;
    name: string;
    gender: string;
    birthDate: string | null;
  };
  school: {
    id: string;
    name: string;
    slug: string | null;
    logoUrl: string | null;
    primaryColor: string | null;
    accentColor: string | null;
    institutionType: string;
  };
  activeClass: {
    classroomName: string;
    academicYear: string;
    gradeLevel: string;
    major: string | null;
  } | null;
  guardians: {
    name: string;
    phone: string | null;
    relation: string;
  }[];
  mustChangePassword: boolean;
  alumni: boolean;
  modules: ModuleKey[];
}

@Injectable()
export class PortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attendanceConfig: AttendanceConfigService,
    private readonly access: AccessService,
    private readonly portalFinance: PortalFinanceService,
    private readonly portalSavings: PortalSavingsService,
  ) {}

  async login(
    dto: PortalLoginDto,
    meta: { ip?: string; userAgent?: string; host?: string },
  ): Promise<{ token: string; expiresAt: Date; profile: PortalProfileView }> {
    const hostSchoolId = await resolveCustomDomainSchoolId(this.prisma, meta.host);
    if (hostSchoolId === null) {
      await argon2.verify(await getDummyHash(), dto.password).catch(() => false);
      throw new UnauthorizedException(LOGIN_FAILED);
    }

    const idf = dto.identifier.trim();
    let candidateSchoolIds: string[] = [];
    if (hostSchoolId) {
      candidateSchoolIds = [hostSchoolId];
    } else if (dto.schoolSlug?.trim()) {
      const s = await this.prisma.school.findUnique({
        where: { slug: dto.schoolSlug.trim().toLowerCase(), status: 'ACTIVE' },
        select: { id: true },
      });
      if (s) candidateSchoolIds = [s.id];
    } else {
      candidateSchoolIds = await this.prisma.lookupStudentAccountSchoolIds(idf);
    }

    const accounts = [];
    for (const sid of candidateSchoolIds.slice(0, 5)) {
      const found = await this.prisma.forSchool(sid, (tx) =>
        tx.studentAccount.findMany({
          where: {
            status: 'ACTIVE',
            schoolId: sid,
            school: { status: 'ACTIVE' },
            student: {
              status: { in: ['ACTIVE', 'GRADUATED'] },
              OR: [{ nisn: idf }, { nis: idf }],
            },
          },
          include: {
            school: { select: { id: true, name: true, slug: true } },
            student: { select: { id: true, status: true } },
          },
          take: 5,
        }),
      );
      accounts.push(...found);
    }

    const modulesBySchool = new Map<string, ReadonlySet<ModuleKey>>();
    for (const a of accounts) {
      if (!modulesBySchool.has(a.schoolId)) {
        setCurrentSchoolId(a.schoolId);
        modulesBySchool.set(a.schoolId, await this.access.activeModules(a.schoolId));
      }
    }
    const eligible = accounts.filter(
      (a) => a.student.status === 'ACTIVE' || modulesBySchool.get(a.schoolId)?.has('alumni'),
    );
    const matched: typeof eligible = [];
    if (eligible.length === 0) {
      await argon2.verify(await getDummyHash(), dto.password).catch(() => false);
    }
    for (const a of eligible) {
      if (await argon2.verify(a.passwordHash, dto.password).catch(() => false)) matched.push(a);
    }
    if (matched.length > 1) {
      throw new BadRequestException({
        code: 'MULTIPLE_SCHOOLS_MATCH',
        message: 'NIS/NISN ditemukan di lebih dari satu sekolah. Masukkan kode slug sekolah.',
      });
    }
    const account = matched[0];
    if (!account) {
      throw new UnauthorizedException(LOGIN_FAILED);
    }
    setCurrentSchoolId(account.schoolId);

    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + env.SESSION_TTL_DAYS * DAY_MS);

    await this.prisma.$transaction(async (tx) => {
      await tx.studentSession.create({
        data: {
          tokenHash: hashSessionToken(token),
          studentAccountId: account.id,
          schoolId: account.schoolId,
          expiresAt,
          ip: meta.ip?.slice(0, 500),
          userAgent: meta.userAgent?.slice(0, 500),
        },
      });
      await tx.studentAccount.update({
        where: { id: account.id },
        data: { lastLoginAt: new Date() },
      });
    });

    const profile = await this.me({
      sessionId: '',
      studentAccountId: account.id,
      studentId: account.studentId,
      schoolId: account.schoolId,
      mustChangePassword: account.mustChangePassword,
      alumni: account.student.status === 'GRADUATED',
      modules: modulesBySchool.get(account.schoolId)!,
    });

    return { token, expiresAt, profile };
  }

  async logout(token: string): Promise<void> {
    const tokenHash = hashSessionToken(token);
    const schoolId = await this.prisma.lookupStudentSessionSchool(tokenHash);
    if (!schoolId) return;
    await this.prisma.forSchool(schoolId, (tx) =>
      tx.studentSession.deleteMany({ where: { tokenHash } }),
    );
  }

  async changePassword(ctx: StudentSessionContext, dto: PortalChangePasswordDto): Promise<void> {
    const account = await this.prisma.studentAccount.findUnique({
      where: { id: ctx.studentAccountId },
    });
    if (!account || account.status !== 'ACTIVE') {
      throw new UnauthorizedException('Akun portal tidak aktif');
    }

    const validCurrent = await argon2
      .verify(account.passwordHash, dto.currentPassword)
      .catch(() => false);
    if (!validCurrent) {
      throw new BadRequestException('Kata sandi saat ini salah');
    }

    const policyErr = passwordPolicyError(dto.newPassword, {
      email: '',
      currentPassword: dto.currentPassword,
    });
    if (policyErr) {
      throw new BadRequestException(policyErr);
    }

    const newHash = await hashPassword(dto.newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.studentAccount.update({
        where: { id: account.id },
        data: { passwordHash: newHash, mustChangePassword: false },
      });
      await tx.studentSession.deleteMany({
        where: { studentAccountId: account.id, id: { not: ctx.sessionId } },
      });
    });
  }

  async me(ctx: StudentSessionContext): Promise<PortalProfileView> {
    const [student, school, enrollment, guardianLinks] = await Promise.all([
      this.prisma.student.findUniqueOrThrow({
        where: { id: ctx.studentId },
        select: {
          id: true,
          nis: true,
          nisn: true,
          name: true,
          gender: true,
          birthDate: true,
        },
      }),
      this.prisma.school.findUniqueOrThrow({
        where: { id: ctx.schoolId },
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          institutionType: true,
          primaryColor: true,
          accentColor: true,
        },
      }),
      this.prisma.enrollment.findFirst({
        where: {
          schoolId: ctx.schoolId,
          studentId: ctx.studentId,
          status: 'ACTIVE',
          academicYear: { isActive: true },
        },
        include: {
          classroom: {
            include: {
              academicYear: { select: { name: true } },
              gradeLevel: { select: { name: true } },
              major: { select: { name: true } },
            },
          },
        },
      }),
      this.prisma.studentGuardian.findMany({
        where: { schoolId: ctx.schoolId, studentId: ctx.studentId },
        include: {
          guardian: { select: { name: true, phone: true } },
        },
      }),
    ]);

    return {
      student: {
        ...student,
        birthDate: student.birthDate ? toYmd(student.birthDate) : null,
      },
      school,
      activeClass: enrollment
        ? {
            classroomName: enrollment.classroom.name,
            academicYear: enrollment.classroom.academicYear.name,
            gradeLevel: enrollment.classroom.gradeLevel.name,
            major: enrollment.classroom.major?.name ?? null,
          }
        : null,
      guardians: guardianLinks.map((g) => ({
        name: g.guardian.name,
        phone: g.guardian.phone,
        relation: g.relation,
      })),
      mustChangePassword: ctx.mustChangePassword,
      alumni: ctx.alumni,
      modules: [...ctx.modules],
    };
  }

  async dashboard(ctx: StudentSessionContext) {
    const [profile, school, financeSummary, savingsSummary, announcements] = await Promise.all([
      this.me(ctx),
      this.prisma.school.findUniqueOrThrow({
        where: { id: ctx.schoolId },
        select: { timezone: true },
      }),
      ctx.modules.has('finance') ? this.portalFinance.unpaidSummary(ctx) : null,
      ctx.modules.has('savings') ? this.portalSavings.summary(ctx) : null,
      !ctx.modules.has('blog')
        ? []
        : this.prisma.blogPost.findMany({
            where: { schoolId: ctx.schoolId, status: 'PUBLISHED' },
            orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
            take: 5,
            select: {
              id: true,
              title: true,
              slug: true,
              excerpt: true,
              isPinned: true,
              publishedAt: true,
              category: { select: { name: true } },
            },
          }),
    ]);

    const todayStr = todayInZone(school.timezone);
    const currentMonth = todayStr.slice(0, 7);
    const attendanceMonth = ctx.modules.has('attendance')
      ? await this.attendance(ctx, currentMonth)
      : null;

    return {
      profile,
      financeSummary,
      savingsSummary,
      attendanceSummary: attendanceMonth
        ? {
            month: currentMonth,
            ...attendanceMonth.counts,
            percentPresent: attendanceMonth.percentPresent,
          }
        : null,
      announcements: announcements.map((a) => ({
        id: a.id,
        title: a.title,
        slug: a.slug,
        excerpt: a.excerpt,
        isPinned: a.isPinned,
        categoryName: a.category?.name ?? null,
        publishedAt: a.publishedAt?.toISOString() ?? null,
      })),
    };
  }

  async attendance(ctx: StudentSessionContext, monthParam?: string) {
    const school = await this.prisma.school.findUniqueOrThrow({
      where: { id: ctx.schoolId },
      select: { timezone: true },
    });
    const month = monthParam ?? todayInZone(school.timezone).slice(0, 7);
    const range = monthRange(month);
    if (!range) {
      throw new BadRequestException('Format bulan tidak valid (YYYY-MM)');
    }

    const [config, holidays, records] = await Promise.all([
      this.attendanceConfig.getForSchool(ctx.schoolId),
      this.prisma.schoolHoliday.findMany({
        where: {
          schoolId: ctx.schoolId,
          date: { gte: range.from, lte: range.to },
        },
        select: { date: true, name: true },
      }),
      this.prisma.attendanceRecord.findMany({
        where: {
          schoolId: ctx.schoolId,
          studentId: ctx.studentId,
          attendanceDay: { date: { gte: range.from, lte: range.to } },
        },
        include: {
          attendanceDay: { select: { date: true } },
        },
        orderBy: { attendanceDay: { date: 'desc' } },
      }),
    ]);

    const holidayByDate = new Map(holidays.map((h) => [toYmd(h.date), h.name]));
    const recordByDate = new Map(
      records.map((r) => [toYmd(r.attendanceDay.date), { status: r.status, note: r.note }]),
    );

    const counts: Record<AttendanceStatus, number> = {
      PRESENT: 0,
      SICK: 0,
      PERMIT: 0,
      ABSENT: 0,
      LATE: 0,
    };

    const days = eachDay(range.from, range.to).map((d) => {
      const ymd = toYmd(d);
      const weekday = isoWeekday(d);
      const isSchoolDay = config.schoolDays.includes(weekday);
      const holiday = holidayByDate.get(ymd) ?? null;
      const rec = recordByDate.get(ymd);
      if (rec && !holiday && isSchoolDay) {
        counts[rec.status] += 1;
      }
      return {
        date: ymd,
        weekday,
        isSchoolDay,
        holiday,
        status: rec?.status ?? null,
        note: rec?.note ?? null,
      };
    });

    const totalRecorded =
      counts.PRESENT + counts.SICK + counts.PERMIT + counts.ABSENT + counts.LATE;
    const percentPresent =
      totalRecorded > 0
        ? Math.round(((counts.PRESENT + counts.LATE) / totalRecorded) * 1000) / 10
        : null;

    return {
      month,
      counts,
      percentPresent,
      days,
    };
  }
}
