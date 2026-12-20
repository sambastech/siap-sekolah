import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BootstrapError } from '../../../bootstrap/errors.js';
import { bootstrapSchool, type BootstrapSchoolResult } from '../../../bootstrap/school.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/index.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { env } from '../../../config/env.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { parseWebsiteConfig } from '../../blog/website/website-config.js';
import { resolveAppDomainIps } from '../../domains/shared/domain-dns.js';
import { PlatformSchoolListItem, PlatformSchoolDetail } from '../shared/platform.types.js';
import { logPlatform } from '../shared/platform-audit.js';
import { PlatformUsageService } from '../shared/platform-usage.service.js';
import { effectiveLocation } from '../shared/school-location.js';
import {
  ListPlatformSchoolsDto,
  CreatePlatformSchoolDto,
  UpdatePlatformSchoolDto,
  SuspendPlatformSchoolDto,
} from './dto/platform-school.dto.js';

@Injectable()
export class PlatformSchoolsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly usage: PlatformUsageService,
  ) {}

  async listSchools(q: ListPlatformSchoolsDto): Promise<Paginated<PlatformSchoolListItem>> {
    const where: Prisma.SchoolWhereInput = {};
    if (q.institutionType) where.institutionType = q.institutionType;
    if (q.search?.trim()) {
      const term = q.search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { slug: { contains: term, mode: 'insensitive' } },
        { npsn: { contains: term, mode: 'insensitive' } },
      ];
    }

    const { skip, take } = toPrismaPage(q);
    const [schools, total] = await Promise.all([
      this.prisma.school.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        select: {
          id: true,
          name: true,
          slug: true,
          npsn: true,
          timezone: true,
          institutionType: true,
          status: true,
          suspendedReason: true,
          suspendedAt: true,
          createdAt: true,
        },
      }),
      this.prisma.school.count({ where }),
    ]);

    const schoolIds = schools.map((s) => s.id);
    const usage = await this.usage.forSchools(schoolIds);
    const metaBySchool = new Map<
      string,
      {
        subscriptions: { moduleKey: string; status: string; startsAt: Date; endsAt: Date | null }[];
        modules: { moduleKey: string; enabled: boolean }[];
      }
    >();
    for (const sid of schoolIds) {
      const meta = await this.prisma.forSchool(sid, async (tx) => {
        const [subscriptions, modules] = await Promise.all([
          tx.schoolSubscription.findMany({
            where: { schoolId: sid },
            select: { moduleKey: true, status: true, startsAt: true, endsAt: true },
            orderBy: { moduleKey: 'asc' },
          }),
          tx.schoolModule.findMany({
            where: { schoolId: sid },
            select: { moduleKey: true, enabled: true },
          }),
        ]);
        return { subscriptions, modules };
      });
      metaBySchool.set(sid, meta);
    }

    return paginated(
      schools.map((s) => {
        const meta = metaBySchool.get(s.id) ?? { subscriptions: [], modules: [] };
        const enabledMap = new Map(meta.modules.map((m) => [m.moduleKey, m.enabled]));
        return {
          id: s.id,
          name: s.name,
          slug: s.slug,
          npsn: s.npsn,
          timezone: s.timezone,
          institutionType: s.institutionType,
          status: s.status,
          suspendedReason: s.suspendedReason,
          suspendedAt: s.suspendedAt?.toISOString() ?? null,
          createdAt: s.createdAt.toISOString(),
          activeStudents: usage.students.get(s.id) ?? 0,
          lastActiveAt: usage.lastActive.get(s.id)?.toISOString() ?? null,
          subscriptions: meta.subscriptions.map((sub) => ({
            moduleKey: sub.moduleKey,
            status: sub.status,
            startsAt: sub.startsAt.toISOString(),
            endsAt: sub.endsAt ? sub.endsAt.toISOString() : null,
            moduleEnabled: enabledMap.get(sub.moduleKey) ?? false,
          })),
        };
      }),
      total,
      q,
    );
  }

  async getSchoolDetail(schoolId: string): Promise<PlatformSchoolDetail> {
    const s = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: {
        id: true,
        name: true,
        slug: true,
        npsn: true,
        timezone: true,
        institutionType: true,
        status: true,
        suspendedReason: true,
        suspendedAt: true,
        latitude: true,
        longitude: true,
        locationSource: true,
        customDomain: true,
        customDomainVerifiedAt: true,
        customDomainRequestedAt: true,
        createdAt: true,
      },
    });
    if (!s) throw new NotFoundException('Sekolah tidak ditemukan');
    const { subscriptions, modules } = await this.prisma.forSchool(schoolId, async (tx) => {
      const [subs, mods] = await Promise.all([
        tx.schoolSubscription.findMany({
          where: { schoolId },
          select: { moduleKey: true, status: true, startsAt: true, endsAt: true },
          orderBy: { moduleKey: 'asc' },
        }),
        tx.schoolModule.findMany({
          where: { schoolId },
          select: { moduleKey: true, enabled: true, config: true },
        }),
      ]);
      return { subscriptions: subs, modules: mods };
    });
    const blogConfig = modules.find((m) => m.moduleKey === 'blog')?.config;
    const locationView = (school: typeof s, website: ReturnType<typeof parseWebsiteConfig>) => {
      const loc = effectiveLocation(school, website);
      return {
        latitude: loc?.latitude ?? null,
        longitude: loc?.longitude ?? null,
        locationSource: loc?.source ?? null,
        address: website.address || null,
      };
    };

    const [usage, appDomainIps] = await Promise.all([
      this.usage.forSchools([schoolId]),
      resolveAppDomainIps(env.PUBLIC_APP_DOMAIN),
    ]);

    const enabledMap = new Map(modules.map((m) => [m.moduleKey, m.enabled]));

    return {
      id: s.id,
      name: s.name,
      slug: s.slug,
      npsn: s.npsn,
      timezone: s.timezone,
      institutionType: s.institutionType,
      status: s.status,
      suspendedReason: s.suspendedReason,
      suspendedAt: s.suspendedAt?.toISOString() ?? null,
      ...locationView(s, parseWebsiteConfig(blogConfig)),
      customDomain: s.customDomain,
      customDomainVerifiedAt: s.customDomainVerifiedAt?.toISOString() ?? null,
      customDomainRequestedAt: s.customDomainRequestedAt?.toISOString() ?? null,
      appDomain: env.PUBLIC_APP_DOMAIN,
      appDomainIps,
      createdAt: s.createdAt.toISOString(),
      activeStudents: usage.students.get(s.id) ?? 0,
      lastActiveAt: usage.lastActive.get(s.id)?.toISOString() ?? null,
      subscriptions: subscriptions.map((sub) => ({
        moduleKey: sub.moduleKey,
        status: sub.status,
        startsAt: sub.startsAt.toISOString(),
        endsAt: sub.endsAt ? sub.endsAt.toISOString() : null,
        moduleEnabled: enabledMap.get(sub.moduleKey) ?? false,
      })),
    };
  }

  async createSchool(dto: CreatePlatformSchoolDto, actor: Access): Promise<BootstrapSchoolResult> {
    let result: BootstrapSchoolResult;
    try {
      result = await bootstrapSchool(this.prisma, {
        name: dto.name,
        slug: dto.slug,
        timezone: dto.timezone,
        npsn: dto.npsn ?? null,
        institutionType: dto.institutionType,
        modules: dto.modules,
        adminEmail: dto.adminEmail,
        adminName: dto.adminName,
        startsAt: dto.startsAt,
        endsAt: dto.endsAt,
      });
    } catch (err) {
      if (err instanceof BootstrapError) {
        throw new BadRequestException(err.message);
      }
      throw err;
    }
    await this.prisma.forSchool(result.schoolId, async (tx) => {
      await logPlatform(this.audit, tx, actor, {
        schoolId: result.schoolId,
        action: 'platform.school.create',
        entity: 'school',
        entityId: result.schoolId,
        after: {
          name: result.name,
          slug: result.slug,
          modules: result.modules,
          adminEmail: result.adminEmail,
        },
      });
    });
    return result;
  }

  async updateSchool(
    schoolId: string,
    dto: UpdatePlatformSchoolDto,
    actor: Access,
  ): Promise<{ id: string }> {
    const identitySelect = {
      name: true,
      slug: true,
      npsn: true,
      timezone: true,
      institutionType: true,
      latitude: true,
      longitude: true,
      locationSource: true,
    } as const;
    const before = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: identitySelect,
    });
    if (!before) throw new NotFoundException('Sekolah tidak ditemukan');

    const data: Prisma.SchoolUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.slug !== undefined) data.slug = dto.slug;
    if (dto.npsn !== undefined) data.npsn = dto.npsn === '' ? null : dto.npsn;
    if (dto.timezone !== undefined) data.timezone = dto.timezone;
    if (dto.institutionType !== undefined) data.institutionType = dto.institutionType;
    if (dto.latitude !== undefined || dto.longitude !== undefined) {
      const lat = dto.latitude ?? null;
      const lng = dto.longitude ?? null;
      if ((lat === null) !== (lng === null)) {
        throw new BadRequestException('Latitude dan longitude harus diisi bersamaan');
      }
      data.latitude = lat;
      data.longitude = lng;
      data.locationSource = lat === null ? null : 'MANUAL';
      if (lat === null) data.geocodeQuery = null;
    }

    try {
      await this.prisma.forSchool(schoolId, async (tx) => {
        const after = await tx.school.update({
          where: { id: schoolId },
          data,
          select: identitySelect,
        });
        await logPlatform(this.audit, tx, actor, {
          schoolId,
          action: 'platform.school.update',
          entity: 'school',
          entityId: schoolId,
          before,
          after,
        });
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException({
          code: 'SCHOOL_IDENTITY_TAKEN',
          message: 'Slug atau NPSN sudah dipakai sekolah lain',
        });
      }
      throw err;
    }
    return { id: schoolId };
  }

  async suspendSchool(
    schoolId: string,
    dto: SuspendPlatformSchoolDto,
    actor: Access,
  ): Promise<{ status: string }> {
    return this.prisma.forSchool(schoolId, async (tx) => {
      const school = await tx.school.findUnique({
        where: { id: schoolId },
        select: { id: true, status: true },
      });
      if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
      if (school.id === actor.schoolId) {
        throw new BadRequestException('Sekolah akun pemilik platform tidak bisa ditangguhkan');
      }
      if (school.status === 'SUSPENDED') {
        throw new ConflictException('Sekolah sudah dalam status ditangguhkan');
      }
      await tx.school.update({
        where: { id: schoolId },
        data: { status: 'SUSPENDED', suspendedReason: dto.reason, suspendedAt: new Date() },
      });
      const revoked = await tx.studentSession.deleteMany({ where: { schoolId } });
      await logPlatform(this.audit, tx, actor, {
        schoolId,
        action: 'platform.school.suspend',
        entity: 'school',
        entityId: schoolId,
        before: { status: 'ACTIVE' },
        after: { status: 'SUSPENDED', reason: dto.reason, revokedStudentSessions: revoked.count },
      });
      return { status: 'SUSPENDED' };
    });
  }

  async activateSchool(schoolId: string, actor: Access): Promise<{ status: string }> {
    return this.prisma.forSchool(schoolId, async (tx) => {
      const school = await tx.school.findUnique({
        where: { id: schoolId },
        select: { status: true, suspendedReason: true },
      });
      if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
      if (school.status === 'ACTIVE') throw new ConflictException('Sekolah sudah aktif');
      await tx.school.update({
        where: { id: schoolId },
        data: { status: 'ACTIVE', suspendedReason: null, suspendedAt: null },
      });
      await logPlatform(this.audit, tx, actor, {
        schoolId,
        action: 'platform.school.activate',
        entity: 'school',
        entityId: schoolId,
        before: { status: 'SUSPENDED', reason: school.suspendedReason },
        after: { status: 'ACTIVE' },
      });
      return { status: 'ACTIVE' };
    });
  }
}
