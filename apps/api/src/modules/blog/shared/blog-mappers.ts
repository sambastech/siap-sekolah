import { Prisma } from '../../../generated/prisma/client.js';
import { BlogCategoryView, BlogPostListItem, BlogPostDetail } from './blog.types.js';

export const catInclude = {
  _count: { select: { posts: true } },
} satisfies Prisma.BlogCategoryInclude;

export type CatRow = Prisma.BlogCategoryGetPayload<{ include: typeof catInclude }>;

export const toCategoryView = (c: CatRow): BlogCategoryView => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  postCount: c._count.posts,
});

export const postListSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  coverImageUrl: true,
  status: true,
  isPinned: true,
  publishedAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, slug: true } },
  author: { select: { id: true, name: true } },
} satisfies Prisma.BlogPostSelect;

export const postInclude = {
  category: { select: { id: true, name: true, slug: true } },
  author: { select: { id: true, name: true } },
} satisfies Prisma.BlogPostInclude;

export type PostListRow = Prisma.BlogPostGetPayload<{ select: typeof postListSelect }>;

export type PostRow = Prisma.BlogPostGetPayload<{ include: typeof postInclude }>;

export const toListItem = (p: PostListRow): BlogPostListItem => ({
  id: p.id,
  title: p.title,
  slug: p.slug,
  excerpt: p.excerpt,
  coverImageUrl: p.coverImageUrl,
  status: p.status,
  isPinned: p.isPinned,
  publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
  updatedAt: p.updatedAt.toISOString(),
  category: p.category,
  author: p.author,
});

export const toDetail = (p: PostRow): BlogPostDetail => ({
  ...toListItem(p),
  content: p.content,
  createdAt: p.createdAt.toISOString(),
});
