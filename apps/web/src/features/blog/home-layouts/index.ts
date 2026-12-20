import type { ComponentType } from 'react';

import type { WebsiteLayoutPreset } from '../types';
import { BentoHomeLayout } from './bento';
import { ClassicHomeLayout } from './classic';
import { GradientHomeLayout } from './gradient';
import { MadrasahHomeLayout } from './madrasah';
import { MinimalHomeLayout } from './minimal';
import { ModernSplitHomeLayout } from './modern-split';
import { NatureHomeLayout } from './nature';
import { NusantaraHomeLayout } from './nusantara';
import { PlayfulHomeLayout } from './playful';
import { PortalHomeLayout } from './portal';
import { PrestigeHomeLayout } from './prestige';
import type { HomeLayoutProps } from './utils';
import { VocationalHomeLayout } from './vocational';

export { AnnouncementTicker } from './shared';
export { CustomTemplateHomeLayout } from './custom-template';
export type { HomeLayoutProps } from './utils';

export type CommunityThemeModule = {
  themeMeta?: {
    id: string;
    name: string;
    description?: string;
    author?: string;
  };
  default?: ComponentType<HomeLayoutProps>;
};

const communityModules = import.meta.glob<CommunityThemeModule>('./community/*.tsx', {
  eager: true,
});

export const COMMUNITY_REACT_LAYOUTS: Record<
  string,
  ComponentType<HomeLayoutProps>
> = Object.fromEntries(
  Object.values(communityModules)
    .filter((mod) => mod.themeMeta?.id && typeof mod.default === 'function')
    .map((mod) => [mod.themeMeta!.id, mod.default!]),
);

export const HOME_LAYOUTS: Record<WebsiteLayoutPreset, ComponentType<HomeLayoutProps>> = {
  classic: ClassicHomeLayout,
  'modern-split': ModernSplitHomeLayout,
  portal: PortalHomeLayout,
  vocational: VocationalHomeLayout,
  madrasah: MadrasahHomeLayout,
  minimal: MinimalHomeLayout,
  playful: PlayfulHomeLayout,
  prestige: PrestigeHomeLayout,
  nature: NatureHomeLayout,
  gradient: GradientHomeLayout,
  nusantara: NusantaraHomeLayout,
  bento: BentoHomeLayout,
};
