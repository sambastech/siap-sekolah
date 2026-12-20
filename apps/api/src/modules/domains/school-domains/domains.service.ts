import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { env } from '../../../config/env.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { NotificationsService } from '../../notifications/notifications/notifications.service.js';
import {
  checkDomainPointsTo,
  isAppDomain,
  resolveAppDomainIps,
  type DomainDnsCheck,
} from '../shared/domain-dns.js';

export type DomainStatus = 'NONE' | 'REQUESTED' | 'PENDING' | 'ACTIVE';

export interface SchoolDomainView {
  slug: string | null;
  customDomain: string | null;
  status: DomainStatus;
  requestedAt: string | null;
  verifiedAt: string | null;
  appDomain: string;
  appDomainIps: string[];
}

export interface DomainChangeResult {
  customDomain: string | null;
  customDomainVerifiedAt: string | null;
  customDomainRequestedAt: string | null;
}

const SCHOOL_SETTINGS_LINK = '/blog/settings';
const platformSchoolLink = (schoolId: string) => `/platform/schools/${schoolId}`;
const SCHOOL_DOMAIN_PERMISSION = 'blog.category.manage';

const domainSelect = {
  name: true,
  slug: true,
  customDomain: true,
  customDomainVerifiedAt: true,
  customDomainRequestedAt: true,
} as const;

export function domainStatus(s: {
  customDomain: string | null;
  customDomainVerifiedAt: Date | null;
  customDomainRequestedAt: Date | null;
}): DomainStatus {
  if (!s.customDomain) return 'NONE';
  if (s.customDomainVerifiedAt) return 'ACTIVE';
  return s.customDomainRequestedAt ? 'REQUESTED' : 'PENDING';
}

const iso = (d: Date | null) => d?.toISOString() ?? null;

function dnsErrorMessage(domain: string, check: DomainDnsCheck): string {
  const found = [...check.cname.map((c) => `CNAME ${c}`), ...check.a.map((ip) => `A ${ip}`)];
  return found.length
    ? `DNS ${domain} belum mengarah ke ${env.PUBLIC_APP_DOMAIN} (ditemukan: ${found.join(', ')})`
    : `DNS ${domain} belum ditemukan. Perubahan DNS bisa butuh beberapa menit sampai beberapa jam.`;
}

@Injectable()
export class DomainsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private assertNotAppDomain(domain: string | null) {
    if (domain && isAppDomain(domain, env.PUBLIC_APP_DOMAIN)) {
      throw new BadRequestException(
        'Domain utama aplikasi tidak bisa dipakai sebagai domain kustom',
      );
    }
  }

  private async loadSchool(schoolId: string) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: domainSelect,
    });
    if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
    return school;
  }

  private rethrowTaken(err: unknown): never {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ConflictException({
        code: 'SCHOOL_DOMAIN_TAKEN',
        message: 'Domain sudah dipakai sekolah lain',
      });
    }
    throw err;
  }

  async getForSchool(access: Access): Promise<SchoolDomainView> {
    const [school, appDomainIps] = await Promise.all([
      this.loadSchool(access.schoolId),
      resolveAppDomainIps(env.PUBLIC_APP_DOMAIN),
    ]);
    return {
      slug: school.slug,
      customDomain: school.customDomain,
      status: domainStatus(school),
      requestedAt: iso(school.customDomainRequestedAt),
      verifiedAt: iso(school.customDomainVerifiedAt),
      appDomain: env.PUBLIC_APP_DOMAIN,
      appDomainIps,
    };
  }

  async requestBySchool(access: Access, domain: string | null): Promise<DomainChangeResult> {
    if (env.SELF_HOSTED) {
      throw new BadRequestException(
        'Di instalasi mandiri, domain diganti lewat konfigurasi variabel PUBLIC_APP_DOMAIN di server.',
      );
    }
    this.assertNotAppDomain(domain);
    const before = await this.loadSchool(access.schoolId);
    if (domain && !before.slug) {
      throw new BadRequestException(
        'Sekolah belum punya alamat website (slug). Hubungi admin SIAP Sekolah.',
      );
    }
    if (before.customDomain === domain) {
      return {
        customDomain: before.customDomain,
        customDomainVerifiedAt: iso(before.customDomainVerifiedAt),
        customDomainRequestedAt: iso(before.customDomainRequestedAt),
      };
    }

    const requestedAt = domain ? new Date() : null;
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.school.update({
          where: { id: access.schoolId },
          data: {
            customDomain: domain,
            customDomainVerifiedAt: null,
            customDomainRequestedAt: requestedAt,
          },
        });
        await this.audit.logAccess(tx, access, {
          action: domain ? 'blog.domain.request' : 'blog.domain.remove',
          entity: 'school',
          entityId: access.schoolId,
          before: { customDomain: before.customDomain, status: domainStatus(before) },
          after: { customDomain: domain },
        });
        if (domain) {
          await this.notifications.notifyPlatform(tx, {
            schoolId: access.schoolId,
            type: 'domain.requested',
            title: 'Pengajuan domain website',
            body: `${before.name} mengajukan domain ${domain}${
              before.customDomain ? ` (sebelumnya ${before.customDomain})` : ''
            }. Pasang domain di server aplikasi lalu aktifkan.`,
            link: platformSchoolLink(access.schoolId),
          });
        } else if (before.customDomain) {
          await this.notifications.notifyPlatform(tx, {
            schoolId: access.schoolId,
            type: 'domain.removed',
            title: 'Domain website dilepas sekolah',
            body: `${before.name} melepas domain ${before.customDomain}. Lepas domain ini dari server aplikasi.`,
            link: platformSchoolLink(access.schoolId),
          });
        }
      });
    } catch (err) {
      this.rethrowTaken(err);
    }
    return {
      customDomain: domain,
      customDomainVerifiedAt: null,
      customDomainRequestedAt: iso(requestedAt),
    };
  }

  async checkForSchool(access: Access): Promise<DomainDnsCheck & { message: string }> {
    const school = await this.loadSchool(access.schoolId);
    if (!school.customDomain) throw new BadRequestException('Belum ada domain yang diajukan');
    const check = await checkDomainPointsTo(school.customDomain, env.PUBLIC_APP_DOMAIN);
    return {
      ...check,
      message: check.ok
        ? `DNS ${school.customDomain} sudah benar. Menunggu admin SIAP Sekolah mengaktifkan domain.`
        : dnsErrorMessage(school.customDomain, check),
    };
  }

  private notifyActivated(client: Prisma.TransactionClient, schoolId: string, domain: string) {
    return this.notifications.notifySchool(client, {
      schoolId,
      type: 'domain.activated',
      title: 'Domain website aktif',
      body: `Website sekolah kini bisa dibuka di https://${domain}/`,
      link: SCHOOL_SETTINGS_LINK,
      permission: SCHOOL_DOMAIN_PERMISSION,
    });
  }

  async setByPlatform(
    schoolId: string,
    domain: string | null,
    actor: Access,
  ): Promise<DomainChangeResult> {
    this.assertNotAppDomain(domain);
    const before = await this.loadSchool(schoolId);
    if (before.customDomain === domain) {
      return {
        customDomain: domain,
        customDomainVerifiedAt: iso(before.customDomainVerifiedAt),
        customDomainRequestedAt: iso(before.customDomainRequestedAt),
      };
    }

    const dnsOk = domain ? (await checkDomainPointsTo(domain, env.PUBLIC_APP_DOMAIN)).ok : false;
    const verifiedAt = dnsOk ? new Date() : null;
    try {
      await this.prisma.forSchool(schoolId, async (tx) => {
        await tx.school.update({
          where: { id: schoolId },
          data: {
            customDomain: domain,
            customDomainVerifiedAt: verifiedAt,
            customDomainRequestedAt: null,
          },
        });
        await this.audit.log(tx, {
          schoolId,
          userId: actor.userId,
          action: 'platform.school.domain',
          entity: 'school',
          entityId: schoolId,
          before: { customDomain: before.customDomain },
          after: { customDomain: domain, verified: dnsOk },
        });
        if (domain && dnsOk) await this.notifyActivated(tx, schoolId, domain);
      });
    } catch (err) {
      this.rethrowTaken(err);
    }
    return {
      customDomain: domain,
      customDomainVerifiedAt: iso(verifiedAt),
      customDomainRequestedAt: null,
    };
  }

  async activateByPlatform(
    schoolId: string,
    actor: Access,
  ): Promise<{ customDomain: string; customDomainVerifiedAt: string }> {
    const school = await this.loadSchool(schoolId);
    if (!school.customDomain) throw new BadRequestException('Sekolah belum punya domain kustom');
    const domain = school.customDomain;

    const check = await checkDomainPointsTo(domain, env.PUBLIC_APP_DOMAIN);
    if (!check.ok) {
      throw new BadRequestException({
        code: 'DOMAIN_DNS_NOT_READY',
        message: dnsErrorMessage(domain, check),
      });
    }

    const wasActive = school.customDomainVerifiedAt !== null;
    const verifiedAt = new Date();
    await this.prisma.forSchool(schoolId, async (tx) => {
      await tx.school.update({
        where: { id: schoolId },
        data: { customDomainVerifiedAt: verifiedAt, customDomainRequestedAt: null },
      });
      await this.audit.log(tx, {
        schoolId,
        userId: actor.userId,
        action: 'platform.school.domain_verify',
        entity: 'school',
        entityId: schoolId,
        after: { customDomain: domain, cname: check.cname, a: check.a },
      });
      if (!wasActive) await this.notifyActivated(tx, schoolId, domain);
    });
    return { customDomain: domain, customDomainVerifiedAt: verifiedAt.toISOString() };
  }
}
