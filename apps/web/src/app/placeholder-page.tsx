import { useLocation } from 'react-router';

import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { findMenuByPath } from '@/config/navigation';

export function Component() {
  const { pathname } = useLocation();
  const menu = findMenuByPath(pathname);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={menu?.label ?? 'Halaman'} description={menu?.module?.name} />
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          Halaman ini sedang dibuat.
        </CardContent>
      </Card>
    </div>
  );
}
