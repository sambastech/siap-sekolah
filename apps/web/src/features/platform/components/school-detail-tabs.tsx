import { DataTable } from '@/components/data-table';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SchoolDomainGuide } from '@/components/school-domain-guide';
import { SchoolDomainCard } from './school-domain-card';
import { PlatformActivityTable } from './platform-activity-table';
import { SchoolUsersTable } from './school-users-table';
import type { SchoolDetailState } from './use-school-detail-state';

export function SchoolDetailTabs({ school }: { school: SchoolDetailState }) {
  const { data, isFetching, refetch, subColumns, subRows } = school;
  if (!data) return null;

  return (
    <Tabs defaultValue="subscriptions">
      <TabsList className="max-w-full justify-start overflow-x-auto">
        <TabsTrigger value="subscriptions">Modul Aktif</TabsTrigger>
        <TabsTrigger value="users">Akun Pengguna</TabsTrigger>
        <TabsTrigger value="domain">Domain Website</TabsTrigger>
        <TabsTrigger value="activity">Riwayat</TabsTrigger>
      </TabsList>

      <TabsContent value="subscriptions" className="mt-4">
        <Card>
          <CardContent className="pt-6 max-md:pt-0">
            <DataTable
              data={subRows}
              columns={subColumns}
              getRowId={(r) => r.moduleKey}
              onRefresh={() => void refetch()}
              isRefreshing={isFetching}
              emptyMessage="Tidak ada modul."
            />
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="users" className="mt-4">
        <Card>
          <CardContent className="pt-6 max-md:pt-0">
            <SchoolUsersTable schoolId={data.id} />
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="domain" className="mt-4">
        <div className="flex flex-col gap-4">
          <SchoolDomainCard key={data.customDomain ?? ''} school={data} />
          <SchoolDomainGuide
            domain={data.customDomain}
            appDomain={data.appDomain}
            appDomainIps={data.appDomainIps}
            schoolName={data.name}
          />
        </div>
      </TabsContent>

      <TabsContent value="activity" className="mt-4">
        <PlatformActivityTable schoolId={data.id} />
      </TabsContent>
    </Tabs>
  );
}
