import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { filtersFromParams, filtersToParams } from '../activity-filters';
import { PlatformActivityTable } from '../components/platform-activity-table';

export function Component() {
  const [params, setParams] = useSearchParams();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Log Aktivitas"
        description="Semua aktivitas di seluruh unit sekolah terdaftar dan tindakan Panel Pengelola. Gunakan filter lanjutan atau klik nilai di tabel untuk menelusuri."
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <PlatformActivityTable
            filters={filtersFromParams(params)}
            onFiltersChange={(next) => setParams(filtersToParams(next), { replace: true })}
          />
        </CardContent>
      </Card>
    </div>
  );
}
