import { useQuery } from '@tanstack/react-query';
import { ChevronRight, FileText } from 'lucide-react';
import { Link } from 'react-router';

import { Card } from '@/components/ui/card';
import { formatDate } from '@/lib/format';

import { getPortalReportCards } from '../portal-modules-api';
import { PortalError, PortalLoading } from '../components/portal-query-state';
import { PortalEmpty, PortalPageHeader } from '../components/portal-ui';
import { softCard } from '../styles';

export function Component() {
  const q = useQuery({ queryKey: ['portal', 'report-cards'], queryFn: getPortalReportCards });
  if (q.isLoading) return <PortalLoading />;
  if (q.error || !q.data) return <PortalError error={q.error} fallback="Gagal memuat data" />;
  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Rapor"
        description="Rapor semester yang sudah diterbitkan wali kelas."
        backTo="/portal"
      />
      {q.data.length === 0 ? (
        <PortalEmpty
          icon={FileText}
          title="Belum ada rapor"
          description="Rapor akan tampil di sini setelah diterbitkan sekolah."
        />
      ) : (
        <Card size="sm" className={`${softCard} gap-0 py-0`}>
          <ul className="divide-y divide-border/50">
            {q.data.map((r) => (
              <li key={r.termId}>
                <Link
                  to={`/portal/report-cards/${r.termId}`}
                  className="flex items-center gap-3 px-4 py-3.5 hover:bg-muted/40"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                    <FileText className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">
                      {r.term} · {r.academicYear}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Kelas {r.classroom}
                      {r.publishedAt ? ` · terbit ${formatDate(r.publishedAt)}` : ''}
                    </span>
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
