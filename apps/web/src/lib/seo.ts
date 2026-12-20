import { useEffect } from 'react';

import { DEMO_MODE } from './site-host';

const DEFAULT_FAVICON = '/favicon.svg';
const JSON_LD_ID = 'school-erp-jsonld';

function toAbsoluteUrl(urlOrPath: string): string {
  if (/^(https?:|data:|blob:)/i.test(urlOrPath)) return urlOrPath;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}${urlOrPath.startsWith('/') ? '' : '/'}${urlOrPath}`;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string): void {
  document.head.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applySchoolFavicon(logoUrl?: string | null): void {
  const href = logoUrl?.trim() ? logoUrl.trim() : DEFAULT_FAVICON;
  const iconLinks = document.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]');
  if (iconLinks.length === 0) {
    upsertLink('icon', href);
  } else {
    iconLinks.forEach((link) => {
      link.setAttribute('href', href);
      if (href === DEFAULT_FAVICON) {
        link.setAttribute('type', 'image/svg+xml');
      } else {
        link.removeAttribute('type');
      }
    });
  }
  upsertLink('apple-touch-icon', href);
}

export type PageSeoOptions = {
  title: string;
  description?: string;
  imageUrl?: string | null;
  canonicalPath?: string;
  type?: 'website' | 'article';
  siteName?: string;
  themeColor?: string | null;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | null;
};

export function usePageSeo(options: PageSeoOptions): void {
  const {
    title,
    description,
    imageUrl,
    canonicalPath,
    type = 'website',
    siteName,
    themeColor,
    noIndex = false,
    jsonLd,
  } = options;

  const jsonLdStr = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    document.title = title;

    const cleanDesc = description?.trim() ?? '';
    if (cleanDesc) {
      upsertMeta('name', 'description', cleanDesc);
      upsertMeta('property', 'og:description', cleanDesc);
      upsertMeta('name', 'twitter:description', cleanDesc);
    }

    upsertMeta('name', 'robots', DEMO_MODE || noIndex ? 'noindex, nofollow' : 'index, follow');

    const canonicalUrl = canonicalPath
      ? toAbsoluteUrl(canonicalPath)
      : typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '';

    if (canonicalUrl) {
      upsertLink('canonical', canonicalUrl);
      upsertMeta('property', 'og:url', canonicalUrl);
    }

    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:locale', 'id_ID');
    if (siteName) {
      upsertMeta('property', 'og:site_name', siteName);
    }

    if (imageUrl?.trim()) {
      const absImg = toAbsoluteUrl(imageUrl.trim());
      upsertMeta('property', 'og:image', absImg);
      upsertMeta('name', 'twitter:image', absImg);
      upsertMeta('name', 'twitter:card', 'summary_large_image');
    } else {
      removeMeta('property', 'og:image');
      removeMeta('name', 'twitter:image');
      upsertMeta('name', 'twitter:card', 'summary');
    }

    upsertMeta('name', 'twitter:title', title);

    if (themeColor?.trim()) {
      upsertMeta('name', 'theme-color', themeColor.trim());
    }

    let script = document.getElementById(JSON_LD_ID) as HTMLScriptElement | null;
    if (jsonLdStr) {
      if (!script) {
        script = document.createElement('script');
        script.id = JSON_LD_ID;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = jsonLdStr;
    } else if (script) {
      script.remove();
    }
  }, [title, description, imageUrl, canonicalPath, type, siteName, themeColor, noIndex, jsonLdStr]);
}
