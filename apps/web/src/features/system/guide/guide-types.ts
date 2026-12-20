import { type LucideIcon } from 'lucide-react';

export type DocGroupKey =
  'getting-started' | 'operations' | 'academic' | 'services' | 'public' | 'system';

export type DocFaq = {
  question: string;
  cause: string;
  solution: string;
};

export type DocStep = {
  title: string;
  detail: string;
  path?: string;
  pathLabel?: string;
  code?: string;
  codeLabel?: string;
};

export type FlowStep = {
  step: string;
  title: string;
  subtitle: string;
  path: string;
  tone: string;
};

export type DocArticle = {
  key: string;
  group: DocGroupKey;
  title: string;
  summary: string;
  icon: LucideIcon;
  badgeColor: string;
  publicOnly?: boolean;
  fullWidthSteps?: boolean;
  openPath?: string;
  openLabel?: string;
  concepts?: string[];
  steps: DocStep[];
  flow?: { title: string; steps: FlowStep[] };
  faqs: DocFaq[];
};
