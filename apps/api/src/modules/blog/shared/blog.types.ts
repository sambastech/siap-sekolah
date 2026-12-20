import { type WebsiteConfig } from '../website/website-config.js';

export interface WebsiteSettingsView {
  schoolSlug: string | null;
  config: WebsiteConfig;
  majors: { code: string; name: string }[];
}

export interface PublicWebsiteHome {
  school: PublicBlogSchool;
  website: WebsiteConfig;
  stats: {
    activeStudents: number;
    classrooms: number;
    majors: number;
    publishedPosts: number;
    activeAcademicYear: string | null;
  };
  majors: { code: string; name: string; imageUrl: string | null; summary: string }[];
  pinnedPosts: BlogPostListItem[];
  latestPosts: BlogPostListItem[];
  categories: { name: string; slug: string }[];
  ppdbOpen: boolean;
}

export interface BlogCategoryView {
  id: string;
  name: string;
  slug: string;
  postCount: number;
}

export interface BlogPostListItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  status: string;
  isPinned: boolean;
  publishedAt: string | null;
  updatedAt: string;
  category: { id: string; name: string; slug: string } | null;
  author: { id: string; name: string };
  viewCount?: number;
}

export interface BlogPostDetail extends BlogPostListItem {
  content: string;
  createdAt: string;
}

export interface BlogDashboardSummary {
  schoolSlug: string | null;
  kpi: {
    publishedPosts: number;
    draftPosts: number;
    archivedPosts: number;
    categoriesCount: number;
    totalMajors: number;
    majorsWithImage: number;
  };
  checklist: {
    hasHeroImage: boolean;
    hasPrincipalGreeting: boolean;
    hasContactInfo: boolean;
    hasAllMajorImages: boolean;
  };
  recentPosts: {
    id: string;
    title: string;
    status: string;
    categoryName: string | null;
    publishedAt: string | null;
    updatedAt: string;
    viewCount: number;
  }[];
  analytics: {
    totalViews: number;
    todayViews: number;
    todayVisitors: number;
    last7DaysViews: number;
    last7DaysVisitors: number;
    last30DaysViews: number;
    last30DaysVisitors: number;
    dailyChart: { date: string; views: number; visitors: number }[];
    topPosts: { id: string; title: string; slug: string; views: number }[];
  };
}

export interface PublicBlogSchool {
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string | null;
  accentColor: string | null;
  customDomain: string | null;
}
