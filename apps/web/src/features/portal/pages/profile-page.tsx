import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, KeyRound, LogOut, Phone, ShieldCheck, User, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';

import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { formatDateShort, getPortalMe, portalKeys, portalLogout } from '../api';
import { softCard, softChip, softHero } from '../styles';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'S';
}

function Section({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <Card size="sm" className={`${softCard} gap-0 py-0`}>
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-2 text-sm font-semibold">
        <span className="flex size-8 items-center justify-center rounded-xl bg-primary/8 text-primary">
          {icon}
        </span>
        {title}
      </div>
      <div className="px-4 pb-2">{children}</div>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/50 py-3 text-sm last:border-b-0">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 text-right font-medium">{children}</span>
    </div>
  );
}

export function Component() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const meQ = useQuery({
    queryKey: portalKeys.me,
    queryFn: getPortalMe,
  });

  const logoutMut = useMutation({
    mutationFn: portalLogout,
    onSuccess: () => {
      qc.removeQueries({ queryKey: ['portal'] });
      void navigate('/portal/login', { replace: true });
    },
  });

  if (meQ.isLoading || !meQ.data) {
    return <Skeleton className="h-64 w-full rounded-3xl" />;
  }

  const { student, activeClass, guardians } = meQ.data;

  return (
    <div className="flex flex-col gap-4 md:grid md:grid-cols-2 md:items-start md:gap-5">
      <section
        className={`${softHero} flex flex-col items-center gap-3 px-5 py-7 text-center md:col-span-2`}
      >
        <div className="flex size-18 items-center justify-center rounded-3xl bg-background text-2xl font-semibold text-primary shadow-sm ring-1 ring-primary/10">
          {initials(student.name)}
        </div>
        <h1 className="text-lg leading-tight font-semibold tracking-tight">{student.name}</h1>
        <div className="flex flex-wrap justify-center gap-2">
          <span className={`${softChip} font-mono`}>NIS {student.nis}</span>
          {activeClass && <span className={softChip}>Kelas {activeClass.classroomName}</span>}
        </div>
      </section>

      <Section icon={<User className="size-4" aria-hidden="true" />} title="Data Diri">
        <Row label="Nama">{student.name}</Row>
        <Row label="NIS / NISN">
          <span className="font-mono text-xs">
            {student.nis}
            {student.nisn ? ` / ${student.nisn}` : ''}
          </span>
        </Row>
        <Row label="Jenis Kelamin">{student.gender === 'MALE' ? 'Laki-laki' : 'Perempuan'}</Row>
        {student.birthDate && <Row label="Tanggal Lahir">{formatDateShort(student.birthDate)}</Row>}
        {activeClass && (
          <Row label="Kelas Aktif">
            {activeClass.classroomName} ({activeClass.academicYear})
          </Row>
        )}
      </Section>

      <div className="flex flex-col gap-4 md:gap-5">
        {guardians.length > 0 && (
          <Section icon={<Users className="size-4" aria-hidden="true" />} title="Wali Murid">
            {guardians.map((g, i) => (
              <div
                key={`${g.name}-${i}`}
                className="flex items-center justify-between gap-3 border-b border-border/50 py-3 last:border-b-0"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{g.name}</div>
                  <div className="text-xs text-muted-foreground">{g.relation}</div>
                </div>
                {g.phone && (
                  <a
                    href={`tel:${g.phone}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-muted/60 px-2.5 py-1 font-mono text-xs text-foreground/80 hover:bg-muted"
                  >
                    <Phone className="size-3" aria-hidden="true" />
                    {g.phone}
                  </a>
                )}
              </div>
            ))}
          </Section>
        )}

        <Section icon={<ShieldCheck className="size-4" aria-hidden="true" />} title="Keamanan Akun">
          <Link
            to="/portal/change-password"
            className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 text-sm font-medium transition-colors hover:bg-muted/50"
          >
            <KeyRound className="size-4 text-muted-foreground" aria-hidden="true" />
            <span className="flex-1">Ganti Kata Sandi</span>
            <ChevronRight className="size-4 text-muted-foreground/60" aria-hidden="true" />
          </Link>
          <button
            type="button"
            disabled={logoutMut.isPending}
            onClick={() => logoutMut.mutate()}
            className="-mx-2 mb-1 flex w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-3 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-60"
          >
            <LogOut className="size-4" aria-hidden="true" />
            <span className="flex-1">Keluar dari Portal</span>
          </button>
        </Section>
      </div>
    </div>
  );
}
