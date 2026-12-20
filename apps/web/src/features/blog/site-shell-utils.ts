import { appHref } from '@/lib/site-host';
import type { ShellContext } from './site/shell-types';

export function footerGroups(ctx: ShellContext) {
  const { base, home } = ctx;
  return {
    pages: [
      { to: home, label: 'Beranda' },
      ...(ctx.hasPrincipal ? [{ to: `${home}#sambutan`, label: `Sambutan ${ctx.leader}` }] : []),
      ...(ctx.hasVisionMission ? [{ to: `${home}#visi-misi`, label: 'Visi & Misi' }] : []),
      { to: `${base}/blog`, label: 'Berita & Pengumuman' },
    ],
    services: [
      ...ctx.majors.slice(0, 4).map((m) => ({ to: `${home}#program`, label: m.name })),
      ...(ctx.ppdbOpen ? [{ to: `${base}/ppdb`, label: 'SPMB Online' }] : []),
      { to: portalHref(ctx), label: 'Portal Siswa' },
    ],
  };
}

export const copyright = (ctx: ShellContext) =>
  `© ${new Date().getFullYear()} ${ctx.schoolName}. Hak cipta dilindungi.`;

export const loginHref = (ctx: ShellContext) =>
  appHref(`/login?school=${encodeURIComponent(ctx.slug)}`);

export const portalHref = (ctx: ShellContext) =>
  appHref(`/portal/login?school=${encodeURIComponent(ctx.slug)}`);
