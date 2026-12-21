import type { DocArticle } from '@/features/system/guide/guide-types';

const SITE_ORIGIN = 'https://siapsekolah.sambastech.web.id';

export function buildGuideJsonLd(
  article: DocArticle | undefined,
  activeKey: string,
): Record<string, unknown> {
  const pageUrl =
    activeKey === 'overview' ? `${SITE_ORIGIN}/panduan` : `${SITE_ORIGIN}/panduan/${activeKey}`;

  const breadcrumbItems: Record<string, unknown>[] = [
    { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${SITE_ORIGIN}/` },
    { '@type': 'ListItem', position: 2, name: 'Panduan', item: `${SITE_ORIGIN}/panduan` },
  ];
  if (article) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 3,
      name: article.title,
      item: pageUrl,
    });
  }

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    },
  ];

  if (article) {
    graph.push({
      '@type': 'TechArticle',
      headline: `${article.title} — Panduan SIAP Sekolah`,
      description: article.summary,
      url: pageUrl,
      inLanguage: 'id-ID',
      publisher: {
        '@type': 'Organization',
        name: 'SIAP Sekolah',
        url: `${SITE_ORIGIN}/`,
      },
    });

    if (article.steps.length > 0) {
      graph.push({
        '@type': 'HowTo',
        name: `Cara Menggunakan ${article.title} di SIAP Sekolah`,
        description: article.summary,
        inLanguage: 'id-ID',
        step: article.steps.map((s, idx) => ({
          '@type': 'HowToStep',
          position: idx + 1,
          name: s.title,
          text: s.detail,
        })),
      });
    }

    if (article.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: article.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `${faq.cause} ${faq.solution}`.trim(),
          },
        })),
      });
    }
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
