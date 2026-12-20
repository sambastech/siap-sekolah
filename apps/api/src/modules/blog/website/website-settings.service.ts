import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { toInstitutionType } from '../../../common/school/institution-type.js';
import { parseWebsiteConfig, websiteConfigSchema } from './website-config.js';
import { WebsiteSettingsView } from '../shared/blog.types.js';
import { UpdateWebsiteSettingsDto } from './dto/website-settings.dto.js';

@Injectable()
export class WebsiteSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getWebsiteSettings(access: Access): Promise<WebsiteSettingsView> {
    const [school, mod] = await Promise.all([
      this.prisma.school.findUnique({
        where: { id: access.schoolId },
        select: { slug: true, institutionType: true },
      }),
      this.prisma.schoolModule.findUnique({
        where: { schoolId_moduleKey: { schoolId: access.schoolId, moduleKey: 'blog' } },
        select: { config: true },
      }),
    ]);
    return {
      schoolSlug: school?.slug ?? null,
      config: {
        ...parseWebsiteConfig(mod?.config),
        institutionType: toInstitutionType(school?.institutionType),
      },
      majors: await this.listMajorOptions(access.schoolId),
    };
  }

  private listMajorOptions(schoolId: string): Promise<{ code: string; name: string }[]> {
    return this.prisma.major.findMany({
      where: { schoolId },
      select: { code: true, name: true },
      orderBy: { code: 'asc' },
    });
  }

  async updateWebsiteSettings(
    access: Access,
    dto: UpdateWebsiteSettingsDto,
  ): Promise<WebsiteSettingsView> {
    const [school, mod] = await Promise.all([
      this.prisma.school.findUnique({
        where: { id: access.schoolId },
        select: { slug: true },
      }),
      this.prisma.schoolModule.findUnique({
        where: { schoolId_moduleKey: { schoolId: access.schoolId, moduleKey: 'blog' } },
        select: { config: true },
      }),
    ]);
    const before = parseWebsiteConfig(mod?.config);
    const cleanedMissions =
      dto.missions !== undefined
        ? dto.missions.map((m) => m.trim()).filter((m) => m.length > 0)
        : undefined;
    const cleanedHighlights =
      dto.highlights !== undefined
        ? dto.highlights
            .map((h) => ({
              title: h.title.trim(),
              description: (h.description ?? '').trim(),
            }))
            .filter((h) => h.title.length > 0)
        : undefined;

    const cleanedPrograms =
      dto.programs !== undefined
        ? dto.programs
            .map((p) => ({
              title: p.title.trim(),
              description: (p.description ?? '').trim(),
              imageUrl: p.imageUrl ?? null,
            }))
            .filter((p) => p.title.length > 0)
        : undefined;

    const cleanedHeroSlides =
      dto.heroSlides !== undefined
        ? dto.heroSlides
            .map((s) => ({
              imageUrl: s.imageUrl.trim(),
              eyebrow: (s.eyebrow ?? '').trim(),
              title: (s.title ?? '').trim(),
              caption: (s.caption ?? '').trim(),
            }))
            .filter((s) => s.imageUrl.length > 0)
        : undefined;

    const cleanedGallery =
      dto.gallery !== undefined
        ? dto.gallery
            .map((g) => ({
              imageUrl: g.imageUrl.trim(),
              title: g.title.trim(),
              caption: (g.caption ?? '').trim(),
              category: (g.category ?? 'Kegiatan').trim() || 'Kegiatan',
            }))
            .filter((g) => g.imageUrl.length > 0 && g.title.length > 0)
        : undefined;

    const cleanedExtracurriculars =
      dto.extracurriculars !== undefined
        ? dto.extracurriculars
            .map((x) => ({
              name: x.name.trim(),
              category: (x.category ?? 'Ekstrakurikuler').trim() || 'Ekstrakurikuler',
              schedule: (x.schedule ?? '').trim(),
              description: (x.description ?? '').trim(),
            }))
            .filter((x) => x.name.length > 0)
        : undefined;

    let location: { latitude: number | null; longitude: number | null } | undefined;
    if (dto.latitude !== undefined || dto.longitude !== undefined) {
      const latitude = dto.latitude ?? null;
      const longitude = dto.longitude ?? null;
      if ((latitude === null) !== (longitude === null)) {
        throw new BadRequestException('Latitude dan longitude harus diisi bersamaan');
      }
      location = { latitude, longitude };
    }

    const merged = websiteConfigSchema.parse({
      ...before,
      ...(dto.layoutPreset !== undefined ? { layoutPreset: dto.layoutPreset } : {}),
      ...(dto.fontPair !== undefined ? { fontPair: dto.fontPair } : {}),
      ...(dto.tagline !== undefined ? { tagline: dto.tagline } : {}),
      ...(dto.heroTitle !== undefined ? { heroTitle: dto.heroTitle } : {}),
      ...(dto.heroSubtitle !== undefined ? { heroSubtitle: dto.heroSubtitle } : {}),
      ...(dto.heroImageUrl !== undefined ? { heroImageUrl: dto.heroImageUrl } : {}),
      ...(cleanedHeroSlides !== undefined ? { heroSlides: cleanedHeroSlides } : {}),
      ...(cleanedGallery !== undefined ? { gallery: cleanedGallery } : {}),
      ...(cleanedExtracurriculars !== undefined
        ? { extracurriculars: cleanedExtracurriculars }
        : {}),
      ...(dto.principalName !== undefined ? { principalName: dto.principalName } : {}),
      ...(dto.principalTitle !== undefined ? { principalTitle: dto.principalTitle } : {}),
      ...(dto.principalPhotoUrl !== undefined ? { principalPhotoUrl: dto.principalPhotoUrl } : {}),
      ...(dto.principalMessage !== undefined ? { principalMessage: dto.principalMessage } : {}),
      ...(dto.vision !== undefined ? { vision: dto.vision } : {}),
      ...(cleanedMissions !== undefined ? { missions: cleanedMissions } : {}),
      ...(dto.address !== undefined ? { address: dto.address } : {}),
      ...(location ?? {}),
      ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
      ...(dto.whatsapp !== undefined ? { whatsapp: dto.whatsapp } : {}),
      ...(dto.email !== undefined ? { email: dto.email } : {}),
      ...(dto.operationalHours !== undefined ? { operationalHours: dto.operationalHours } : {}),
      ...(dto.accreditation !== undefined ? { accreditation: dto.accreditation } : {}),
      ...(dto.socialLinks !== undefined
        ? {
            socialLinks: {
              instagram: dto.socialLinks.instagram ?? null,
              facebook: dto.socialLinks.facebook ?? null,
              youtube: dto.socialLinks.youtube ?? null,
              tiktok: dto.socialLinks.tiktok ?? null,
            },
          }
        : {}),
      ...(cleanedHighlights !== undefined ? { highlights: cleanedHighlights } : {}),
      ...(dto.majorMedia !== undefined ? { majorMedia: dto.majorMedia } : {}),
      ...(dto.programsTitle !== undefined ? { programsTitle: dto.programsTitle } : {}),
      ...(cleanedPrograms !== undefined ? { programs: cleanedPrograms } : {}),
      ...(dto.customHtml !== undefined ? { customHtml: dto.customHtml } : {}),
      ...(dto.customCss !== undefined ? { customCss: dto.customCss } : {}),
      ...(dto.customHeaderHtml !== undefined ? { customHeaderHtml: dto.customHeaderHtml } : {}),
      ...(dto.customFooterHtml !== undefined ? { customFooterHtml: dto.customFooterHtml } : {}),
      ...(dto.activeCommunityThemeId !== undefined
        ? { activeCommunityThemeId: dto.activeCommunityThemeId }
        : {}),
      ...(dto.installedThemes !== undefined ? { installedThemes: dto.installedThemes } : {}),
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.schoolModule.update({
        where: { schoolId_moduleKey: { schoolId: access.schoolId, moduleKey: 'blog' } },
        data: { config: merged },
      });
      if (dto.primaryColor !== undefined || dto.accentColor !== undefined) {
        await tx.school.update({
          where: { id: access.schoolId },
          data: {
            ...(dto.primaryColor !== undefined
              ? { primaryColor: dto.primaryColor.toLowerCase() }
              : {}),
            ...(dto.accentColor !== undefined
              ? { accentColor: dto.accentColor.toLowerCase() }
              : {}),
          },
        });
      }
      await this.audit.logAccess(tx, access, {
        action: 'blog.settings.update',
        entity: 'school_module',
        entityId: `${access.schoolId}:blog`,
        before,
        after: merged,
      });
    });

    return {
      schoolSlug: school?.slug ?? null,
      config: merged,
      majors: await this.listMajorOptions(access.schoolId),
    };
  }
}
