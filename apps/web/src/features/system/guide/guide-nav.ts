import { GitBranch } from 'lucide-react';
import { DOC_ARTICLES } from './guide-articles';
import type { DocGroupKey } from './guide-types';

export const NAV_ITEMS = [
  {
    key: 'overview',
    group: 'getting-started' as DocGroupKey,
    title: 'Ringkasan & Flowchart Alur',
    icon: GitBranch,
    publicOnly: false,
  },
  ...DOC_ARTICLES.map((a) => ({
    key: a.key,
    group: a.group,
    title: a.title,
    icon: a.icon,
    publicOnly: a.publicOnly ?? false,
  })),
];
