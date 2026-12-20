import type { RouteObject } from 'react-router';

import type { AppModule } from '@/config/modules';
import { academicModule, academicPages, academicRoutes } from '@/features/academic/module';
import { cbtModule, cbtPages, cbtRoutes } from '@/features/cbt/module';
import { disciplineModule, disciplinePages, disciplineRoutes } from '@/features/discipline/module';
import { evotingModule, evotingPages, evotingRoutes } from '@/features/evoting/module';
import { habitsModule, habitsPages, habitsRoutes } from '@/features/habits/module';
import { alumniModule, alumniPages } from '@/features/alumni/module';
import { pklModule, pklPages } from '@/features/pkl/module';
import { guestbookModule, guestbookPages } from '@/features/guestbook/module';
import { hrisModule, hrisPages } from '@/features/hris/module';
import { inventoryModule, inventoryPages, inventoryRoutes } from '@/features/inventory/module';
import { lettersModule, lettersPages, lettersRoutes } from '@/features/letters/module';
import { libraryModule, libraryPages } from '@/features/library/module';
import { safetyModule, safetyPages, safetyRoutes } from '@/features/safety/module';

export type ExtraRoute = {
  path: string;
  code: string | string[];
  module: string;
  page: RouteObject['lazy'];
};

export const EXTRA_MODULES: AppModule[] = [
  hrisModule,
  disciplineModule,
  libraryModule,
  guestbookModule,
  inventoryModule,
  evotingModule,
  academicModule,
  cbtModule,
  lettersModule,
  safetyModule,
  habitsModule,
  alumniModule,
  pklModule,
];

export const EXTRA_PAGES: Record<string, RouteObject['lazy']> = {
  ...hrisPages,
  ...disciplinePages,
  ...libraryPages,
  ...guestbookPages,
  ...inventoryPages,
  ...evotingPages,
  ...academicPages,
  ...cbtPages,
  ...lettersPages,
  ...safetyPages,
  ...habitsPages,
  ...alumniPages,
  ...pklPages,
};

export const EXTRA_MODULE_ROUTES: ExtraRoute[] = [
  ...disciplineRoutes,
  ...inventoryRoutes,
  ...evotingRoutes,
  ...academicRoutes,
  ...cbtRoutes,
  ...lettersRoutes,
  ...safetyRoutes,
  ...habitsRoutes,
];
