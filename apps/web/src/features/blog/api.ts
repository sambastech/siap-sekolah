import { api, type Paginated } from '@/lib/api';

import type {
  BlogCategory,
  BlogPostDetail,
  BlogPostListItem,
  PostStatus,
  PublicBlogSchool,
  PublicWebsiteHome,
  WebsiteConfig,
  WebsiteSettingsResponse,
} from './types';

function toQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function listBlogCategories() {
  return api.get<BlogCategory[]>('/blog/categories');
}

export function createBlogCategory(body: { name: string; slug?: string }) {
  return api.post<BlogCategory>('/blog/categories', body);
}

export function updateBlogCategory(id: string, body: { name?: string; slug?: string }) {
  return api.patch<BlogCategory>(`/blog/categories/${id}`, body);
}

export function deleteBlogCategory(id: string) {
  return api.delete<void>(`/blog/categories/${id}`);
}

export type ListBlogPostsParams = {
  page?: number;
  pageSize?: number;
  status?: PostStatus;
  categoryId?: string;
  search?: string;
};

export function listBlogPosts(params: ListBlogPostsParams = {}) {
  return api.get<Paginated<BlogPostListItem>>(`/blog/posts${toQuery(params)}`);
}

export function getBlogPost(id: string) {
  return api.get<BlogPostDetail>(`/blog/posts/${id}`);
}

export function createBlogPost(body: {
  title: string;
  slug?: string;
  categoryId?: string | null;
  excerpt?: string | null;
  content: string;
  coverImageUrl?: string | null;
  isPinned?: boolean;
}) {
  return api.post<BlogPostDetail>('/blog/posts', body);
}

export function updateBlogPost(
  id: string,
  body: {
    title?: string;
    slug?: string;
    categoryId?: string | null;
    excerpt?: string | null;
    content?: string;
    coverImageUrl?: string | null;
    isPinned?: boolean;
  },
) {
  return api.patch<BlogPostDetail>(`/blog/posts/${id}`, body);
}

export function publishBlogPost(id: string) {
  return api.post<BlogPostDetail>(`/blog/posts/${id}/publish`);
}

export function archiveBlogPost(id: string) {
  return api.post<BlogPostDetail>(`/blog/posts/${id}/archive`);
}

export function deleteBlogPost(id: string) {
  return api.delete<void>(`/blog/posts/${id}`);
}

export function listPublicBlogPosts(
  schoolSlug: string,
  params: { page?: number; pageSize?: number; categorySlug?: string; search?: string } = {},
) {
  return api.get<{
    school: PublicBlogSchool;
    categories: { name: string; slug: string }[];
    data: BlogPostListItem[];
    meta: { page: number; pageSize: number; total: number };
  }>(`/public/blog/${encodeURIComponent(schoolSlug)}/posts${toQuery(params)}`);
}

export function getPublicBlogPost(schoolSlug: string, postSlug: string) {
  return api.get<{
    school: PublicBlogSchool;
    post: BlogPostDetail;
    relatedPosts: BlogPostListItem[];
  }>(`/public/blog/${encodeURIComponent(schoolSlug)}/posts/${encodeURIComponent(postSlug)}`);
}

export function getWebsiteSettings() {
  return api.get<WebsiteSettingsResponse>('/blog/settings');
}

export function updateWebsiteSettings(
  body: Partial<WebsiteConfig> & { primaryColor?: string; accentColor?: string },
) {
  return api.put<WebsiteSettingsResponse>('/blog/settings', body);
}

export async function uploadWebsiteMedia(
  file: File,
): Promise<{ url: string; mime: string; size: number }> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/blog/media', {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    mime?: string;
    size?: number;
    error?: { message?: string };
    message?: string;
  };
  if (!res.ok || !data.url) {
    throw new Error(
      data.error?.message || data.message || `Gagal mengunggah gambar (${res.status})`,
    );
  }
  return { url: data.url, mime: data.mime ?? 'image/jpeg', size: data.size ?? file.size };
}

export function getDefaultPublicWebsiteHome() {
  return api.get<PublicWebsiteHome>('/public/blog/home');
}

export function getPublicWebsiteHome(schoolSlug: string) {
  return api.get<PublicWebsiteHome>(`/public/blog/${encodeURIComponent(schoolSlug)}/home`);
}
