import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ReportCardView } from '@/features/academic/components/report-card-view';
import { printReportCard } from '@/features/academic/print-report-card';

import { getPortalReportCard } from '../portal-modules-api';
import { PortalError, PortalLoading } from '../components/portal-query-state';
import { pageTitle, softCard } from '../styles';

export function Component() {
  const { termId = '' } = useParams();
  const q = useQuery({
    queryKey: ['portal', 'report-card', termId],
    queryFn: () => getPortalReportCard(termId),
  });
  if (q.isLoading) return <PortalLoading />;
  if (q.error || !q.data) return <PortalError error={q.error} fallback="Rapor tidak ditemukan" />;
  return (
    <div className="flex flex-col gap-5">
      <Link
        to="/portal/report-cards"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Rapor
      </Link>
      <div className="flex items-center justify-between gap-3">
        <h1 className={pageTitle}>Rapor {q.data.term.name}</h1>
        <Button variant="outline" size="sm" onClick={() => printReportCard(q.data)}>
          <Printer className="size-4" aria-hidden="true" />
          Cetak
        </Button>
      </div>
      <Card size="sm" className={`${softCard} p-4`}>
        <ReportCardView report={q.data} />
      </Card>
    </div>
  );
}
