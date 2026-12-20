import type { InstitutionTerms } from '../site-terms';
import type { WebsiteConfig } from '../types';

export type NavItem = { to: string; label: string; active: boolean };

export type ShellContext = {
  base: string;
  home: string;
  slug: string;
  schoolName: string;
  logoUrl?: string | null;
  tagline: string;
  website?: WebsiteConfig;
  majors: { code: string; name: string }[];
  activeAcademicYear?: string | null;
  ppdbOpen: boolean;
  terms: InstitutionTerms;
  leader: string;
  hasPrincipal: boolean;
  hasVisionMission: boolean;
  navItems: NavItem[];
  onNavigate: (to: string) => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
};

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;
