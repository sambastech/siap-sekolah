import { ArrowRight, GraduationCap, Mail, Puzzle, Settings2, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { moduleInfo } from '@/config/module-info';
import { MODULES } from '@/config/modules';
import { visibleMenus } from '@/config/navigation';
import { useMe, usePermission } from '@/features/auth/use-me';
import { useTermText } from '@/features/auth/use-institution-terms';

type Status = 'active' | 'inactive';

type ModuleCard = {
  key: string;
  name: string;
  subtitle: string;
  icon: LucideIcon;
  inactiveIconClass: string;
  status: Status;
  openPath: string | null;
  entryLabel: string | null;
};

const STATUS_LABEL: Record<Status, string> = {
  active: 'Aktif',
  inactive: 'Belum aktif',
};

export function Component() {
  const { data: me } = useMe();
  const canManageModules = usePermission('system.module.manage');
  const t = useTermText();
  if (!me) return null;

  const configuredCards: ModuleCard[] = MODULES.map((module): ModuleCard => {
    const active = me.modules.some((m) => m.key === module.key);
    const menus = active ? visibleMenus(module, me) : [];
    const info = moduleInfo(module.key);
    return {
      key: module.key,
      name: module.name,
      subtitle: t(info.description),
      icon: module.icon,
      inactiveIconClass: info.iconClass,
      status: active ? 'active' : 'inactive',
      openPath: menus[0]?.path ?? null,
      entryLabel: menus[0]?.label ?? null,
    };
  });

  const portalTheme = moduleInfo('portal');
  const portalCard: ModuleCard = {
    key: 'portal',
    name: 'Portal Siswa',
    subtitle: t(portalTheme.description),
    icon: GraduationCap,
    inactiveIconClass: portalTheme.iconClass,
    status: 'active',
    openPath: '/portal/login',
    entryLabel: 'Login Siswa',
  };

  const activeCards = [...configuredCards.filter((c) => c.status === 'active'), portalCard];
  const inactiveCards = configuredCards.filter((c) => c.status !== 'active');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Halo, ${me.user.name}`}
        description={`${me.school.name} · Pilih modul untuk mulai bekerja`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="tabular-nums">
              {activeCards.length} modul aktif
            </Badge>
            {canManageModules && (
              <Button asChild size="sm" variant="outline">
                <Link to="/settings?tab=modules">
                  <Settings2 className="mr-1.5 size-4" aria-hidden="true" />
                  Kelola Modul
                </Link>
              </Button>
            )}
          </div>
        }
      />

      {activeCards.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="active-modules-heading">
          <h2
            id="active-modules-heading"
            className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
          >
            Modul Aktif
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {activeCards.map((card) => (
              <ActiveModuleCard key={card.key} card={card} />
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="other-modules-heading">
        <h2
          id="other-modules-heading"
          className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
        >
          {inactiveCards.length > 0 ? 'Modul Lainnya' : 'Butuh Modul Lain?'}
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {inactiveCards.map((card) => {
            const inner = (
              <>
                <div
                  className={`flex size-11 shrink-0 items-center justify-center rounded-xl opacity-60 grayscale-[40%] ${card.inactiveIconClass}`}
                >
                  <card.icon className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <div className="truncate text-sm font-medium text-muted-foreground">
                      {card.name}
                    </div>
                    <Badge variant="outline" className="shrink-0 text-2xs">
                      {STATUS_LABEL[card.status]}
                    </Badge>
                  </div>
                  <p
                    className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground"
                    title={card.subtitle}
                  >
                    {card.subtitle}
                  </p>
                  {canManageModules && (
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                      Aktifkan di Pengaturan
                      <ArrowRight className="size-3" aria-hidden="true" />
                    </span>
                  )}
                </div>
              </>
            );
            return canManageModules ? (
              <Link
                key={card.key}
                to="/settings?tab=modules"
                data-testid={`module-card-${card.key}`}
                className="group flex items-center gap-3 rounded-xl border border-dashed bg-muted/30 p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
              >
                {inner}
              </Link>
            ) : (
              <div
                key={card.key}
                data-testid={`module-card-${card.key}`}
                className="flex items-center gap-3 rounded-xl border border-dashed bg-muted/30 p-4"
              >
                {inner}
              </div>
            );
          })}

          <a
            href="mailto:widodo.labs@gmail.com?subject=Permintaan%20Modul%20Custom"
            data-testid="module-card-custom"
            className="group flex items-center gap-3 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4 transition-colors hover:border-primary hover:bg-primary/10"
          >
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Puzzle className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">Modul Custom</div>
              <p className="inline-flex max-w-full items-center gap-1 text-xs text-primary group-hover:underline">
                <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">widodo.labs@gmail.com</span>
              </p>
            </div>
          </a>
        </div>
      </section>
    </div>
  );
}

function ActiveModuleCard({ card }: { card: ModuleCard }) {
  const cls =
    'group flex items-center gap-3 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/40 hover:bg-accent/40';
  const inner = (
    <>
      <div
        className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${card.inactiveIconClass}`}
      >
        <card.icon className="size-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <h3 className="truncate text-[15px] font-semibold">{card.name}</h3>
          <span className="inline-flex shrink-0 items-center gap-1 text-2xs font-medium text-emerald-700">
            <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            {STATUS_LABEL[card.status]}
          </span>
        </div>
        <p
          className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground"
          title={card.subtitle}
        >
          {card.subtitle}
        </p>
      </div>
      {card.openPath && (
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-muted-foreground group-hover:text-primary">
          <span>Buka</span>
          <ArrowRight
            className="size-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      )}
    </>
  );

  if (card.openPath) {
    return (
      <Link
        to={card.openPath}
        data-testid={`module-card-${card.key}`}
        className={`${cls} focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none`}
      >
        {inner}
      </Link>
    );
  }

  return (
    <div data-testid={`module-card-${card.key}`} className={cls}>
      {inner}
    </div>
  );
}
