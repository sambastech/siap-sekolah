import { useMemo } from 'react';

import { renderSanitizedCustomBlock } from './custom-template-utils';
import {
  blogHref,
  formatDate,
  formatNumber,
  hasPrincipal,
  hasVisionMission,
  postHref,
  ppdbHref,
  type HomeLayoutProps,
} from './utils';

export function CustomTemplateHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, pinnedPosts, latestPosts, categories } = data;

  const safeHtml = useMemo(() => {
    const ctx: Record<string, unknown> = {
      heroTitle,
      school: {
        name: school.name,
        slug: school.slug,
        logoUrl: school.logoUrl ?? '',
        primaryColor: school.primaryColor ?? '#172554',
        accentColor: school.accentColor ?? '#d97706',
      },
      website: {
        tagline: website.tagline,
        heroSubtitle: website.heroSubtitle,
        heroImageUrl: website.heroImageUrl ?? '',
        principalName: website.principalName,
        principalTitle: website.principalTitle,
        principalPhotoUrl: website.principalPhotoUrl ?? '',
        principalMessage: website.principalMessage,
        vision: website.vision,
        address: website.address,
        phone: website.phone,
        email: website.email,
        programsTitle: website.programsTitle || terms.program,
      },
      stats: {
        activeStudents: formatNumber(stats.activeStudents),
        classrooms: formatNumber(stats.classrooms),
        majors: formatNumber(stats.majors),
        publishedPosts: formatNumber(stats.publishedPosts),
        activeAcademicYear: stats.activeAcademicYear ?? '',
      },
      terms: {
        unit: terms.unit,
        program: terms.program,
        student: terms.student,
        classGroup: terms.classGroup,
      },
      ppdbOpen: !!data.ppdbOpen,
      hasPrincipal: hasPrincipal(data),
      hasVisionMission: hasVisionMission(data),
      ppdbUrl: ppdbHref(school.slug),
      blogUrl: blogHref(school.slug),
      majors: majors.map((m) => ({
        code: m.code,
        name: m.name,
        summary: m.summary,
        imageUrl: m.imageUrl ?? '',
      })),
      highlights: website.highlights ?? [],
      missions: (website.missions ?? []).map((text, idx) => ({ text, index: idx + 1 })),
      pinnedPosts: pinnedPosts.map((p) => ({
        title: p.title,
        excerpt: p.excerpt ?? '',
        coverImageUrl: p.coverImageUrl ?? '',
        url: postHref(school.slug, p.slug),
        publishedDate: formatDate(p.publishedAt),
        categoryName: p.category?.name ?? '',
        authorName: p.author.name,
      })),
      latestPosts: latestPosts.map((p) => ({
        title: p.title,
        excerpt: p.excerpt ?? '',
        coverImageUrl: p.coverImageUrl ?? '',
        url: postHref(school.slug, p.slug),
        publishedDate: formatDate(p.publishedAt),
        categoryName: p.category?.name ?? '',
        authorName: p.author.name,
      })),
      categories: categories.map((c) => ({
        name: c.name,
        slug: c.slug,
        url: blogHref(school.slug, c.slug),
      })),
    };

    return renderSanitizedCustomBlock(website.customHtml ?? '', ctx);
  }, [
    categories,
    data,
    heroTitle,
    latestPosts,
    majors,
    pinnedPosts,
    school,
    stats,
    terms,
    website,
  ]);

  return (
    <div className="simschool-custom-theme">
      <div dangerouslySetInnerHTML={{ __html: safeHtml }} />
    </div>
  );
}
