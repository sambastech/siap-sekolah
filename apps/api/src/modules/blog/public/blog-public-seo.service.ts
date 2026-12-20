import { Injectable, NotFoundException } from '@nestjs/common';
import type { Request } from 'express';

import { PrismaService } from '../../../prisma/prisma.service.js';
import { parseWebsiteConfig } from '../website/website-config.js';

import { env } from '../../../config/env.js';
import { BRAND } from '../../../config/brand.js';
import { isPrimaryAppHost, resolveHostSchool } from '../../../common/http/request-host.js';
import { setCurrentSchoolId } from '../../../common/request-context/request-context.js';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function extractRequestOrigin(req: Request): { bareHost: string; origin: string } {
  const rawHostHeader = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  const bareHost = rawHostHeader.toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
  const proto = rawProto === 'http' ? 'http' : 'https';
  const origin = rawHostHeader ? `${proto}://${rawHostHeader}` : '';
  return { bareHost, origin };
}

@Injectable()
export class BlogPublicSeoService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveSchoolForSeo(req: Request) {
    const { bareHost, origin } = extractRequestOrigin(req);
    if (!bareHost || !origin || isPrimaryAppHost(bareHost, env.PUBLIC_APP_DOMAIN)) {
      throw new NotFoundException('Gunakan berkas statis untuk domain utama');
    }

    const now = new Date();
    const resolved = await resolveHostSchool(this.prisma, bareHost);
    const schoolRow = resolved.school?.status === 'ACTIVE' ? resolved.school : null;
    if (!schoolRow) {
      throw new NotFoundException('Website sekolah tidak ditemukan');
    }
    setCurrentSchoolId(schoolRow.id);

    const [modules, blogSub] = await Promise.all([
      this.prisma.schoolModule.findMany({
        where: { schoolId: schoolRow.id, moduleKey: { in: ['blog', 'ppdb', 'guestbook'] } },
        select: { moduleKey: true, enabled: true, config: true },
      }),
      env.SELF_HOSTED
        ? Promise.resolve({ id: 'self-hosted' })
        : this.prisma.schoolSubscription.findFirst({
            where: {
              schoolId: schoolRow.id,
              moduleKey: 'blog',
              status: 'ACTIVE',
              startsAt: { lte: now },
              OR: [{ endsAt: null }, { endsAt: { gt: now } }],
            },
            select: { id: true },
          }),
    ]);
    const blogMod = modules.find((m) => m.moduleKey === 'blog');
    if (!blogMod?.enabled || !blogSub) {
      throw new NotFoundException('Website sekolah tidak ditemukan');
    }
    const school = { id: schoolRow.id, name: schoolRow.name, slug: schoolRow.slug, modules };
    const ppdbEnabled = modules.some((m) => m.moduleKey === 'ppdb' && m.enabled);
    const guestbookEnabled = modules.some((m) => m.moduleKey === 'guestbook' && m.enabled);
    const website = parseWebsiteConfig(blogMod.config);

    const posts = await this.prisma.blogPost.findMany({
      where: {
        schoolId: school.id,
        status: 'PUBLISHED',
        publishedAt: { lte: now },
      },
      orderBy: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }],
      take: 500,
      select: {
        slug: true,
        title: true,
        excerpt: true,
        publishedAt: true,
        updatedAt: true,
      },
    });

    return {
      origin,
      school,
      website,
      ppdbEnabled,
      guestbookEnabled,
      posts,
    };
  }

  async buildSitemapXml(req: Request): Promise<string> {
    const { origin, ppdbEnabled, guestbookEnabled, posts } = await this.resolveSchoolForSeo(req);
    const today = new Date().toISOString().slice(0, 10);

    const staticUrls = [
      { loc: `${origin}/`, lastmod: today, changefreq: 'weekly', priority: '1.0' },
      { loc: `${origin}/blog`, lastmod: today, changefreq: 'daily', priority: '0.9' },
      ...(ppdbEnabled
        ? [{ loc: `${origin}/ppdb`, lastmod: today, changefreq: 'weekly', priority: '0.8' }]
        : []),
      ...(guestbookEnabled
        ? [{ loc: `${origin}/guestbook`, lastmod: today, changefreq: 'monthly', priority: '0.5' }]
        : []),
    ];

    const postUrls = posts.map((post) => {
      const modDate = (post.updatedAt ?? post.publishedAt ?? new Date()).toISOString().slice(0, 10);
      return {
        loc: `${origin}/blog/${encodeURIComponent(post.slug)}`,
        lastmod: modDate,
        changefreq: 'monthly',
        priority: '0.7',
      };
    });

    const items = [...staticUrls, ...postUrls]
      .map(
        (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
      )
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
  }

  async buildRobotsTxt(req: Request): Promise<string> {
    const { origin } = await this.resolveSchoolForSeo(req);
    return `User-agent: *
Allow: /
Allow: /blog
Allow: /ppdb
Allow: /guestbook
Allow: /llms.txt
Disallow: /api
Disallow: /app
Disallow: /core
Disallow: /finance
Disallow: /savings
Disallow: /attendance
Disallow: /academic
Disallow: /cbt
Disallow: /hris
Disallow: /discipline
Disallow: /library
Disallow: /inventory
Disallow: /evoting
Disallow: /letters
Disallow: /safety
Disallow: /habits
Disallow: /alumni
Disallow: /modules
Disallow: /settings
Disallow: /audit
Disallow: /guide
Disallow: /platform
Disallow: /portal
Disallow: /login
Disallow: /change-password

User-agent: OAI-SearchBot
Allow: /
Allow: /blog
Allow: /ppdb
Allow: /llms.txt
Disallow: /api
Disallow: /login
Disallow: /portal

User-agent: PerplexityBot
Allow: /
Allow: /blog
Allow: /ppdb
Allow: /llms.txt
Disallow: /api
Disallow: /login
Disallow: /portal

User-agent: ClaudeBot
Allow: /
Allow: /blog
Allow: /ppdb
Allow: /llms.txt
Disallow: /api
Disallow: /login
Disallow: /portal

User-agent: Google-Extended
Allow: /
Allow: /blog
Allow: /ppdb
Allow: /llms.txt
Disallow: /api
Disallow: /login
Disallow: /portal

Sitemap: ${origin}/sitemap.xml
`;
  }

  async buildLlmsTxt(req: Request): Promise<string> {
    const { origin, school, website, ppdbEnabled, guestbookEnabled, posts } =
      await this.resolveSchoolForSeo(req);
    const description =
      website.heroSubtitle?.trim() ||
      website.tagline?.trim() ||
      website.vision?.trim() ||
      `Website resmi ${school.name} (${BRAND.name}).`;

    const lines = [
      `# ${school.name}`,
      '',
      `> ${description.replace(/\s+/g, ' ')}`,
      '',
      '## Informasi Sekolah',
      `- Website resmi: ${origin}/`,
      `- Berita & Pengumuman: ${origin}/blog`,
      ...(ppdbEnabled ? [`- Pendaftaran Siswa Baru (SPMB/PPDB): ${origin}/ppdb`] : []),
      ...(guestbookEnabled ? [`- Buku Tamu Online: ${origin}/guestbook`] : []),
      ...(website.address ? [`- Alamat: ${website.address}`] : []),
      ...(website.phone ? [`- Telepon: ${website.phone}`] : []),
      ...(website.email ? [`- Email: ${website.email}`] : []),
    ];

    if (posts.length > 0) {
      lines.push('', '## Berita & Artikel Terbaru');
      for (const post of posts.slice(0, 30)) {
        const excerpt = post.excerpt ? `: ${post.excerpt.replace(/\s+/g, ' ')}` : '';
        lines.push(`- [${post.title}](${origin}/blog/${encodeURIComponent(post.slug)})${excerpt}`);
      }
    }

    lines.push('');
    return lines.join('\n');
  }
}
