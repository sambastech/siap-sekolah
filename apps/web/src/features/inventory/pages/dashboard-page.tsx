import { Boxes, Package, Plus, Wallet, Wrench } from 'lucide-react';
import { useCallback, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { formatRupiah } from '@/lib/format';

import { DisposeDialog } from '../components/dispose-dialog';
import { ItemDialog } from '../components/item-dialog';
import { useItemColumns } from '../components/use-item-columns';
import { useInventoryDashboard } from '../hooks';
import { CONDITION_LABEL } from '../labels';
import type { InventoryItem } from '../types';

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canManage = perms.has('inventory.item.manage');
  const { data, isLoading, error, refetch } = useInventoryDashboard();
  const [editing, setEditing] = useState<InventoryItem | 'new' | null>(null);
  const [disposing, setDisposing] = useState<InventoryItem | null>(null);
  const onEdit = useCallback((i: InventoryItem) => setEditing(i), []);
  const onDispose = useCallback((i: InventoryItem) => setDisposing(i), []);
  const columns = useItemColumns({
    canManage,
    canDispose: perms.has('inventory.item.dispose'),
    onEdit,
    onDispose,
  });
  const damaged = (data?.byCondition ?? [])
    .filter((c) => c.condition !== 'GOOD')
    .reduce((s, c) => s + c.items, 0);
  const maxLoc = Math.max(1, ...(data?.byLocation ?? []).map((l) => l.items));

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Inventaris"
        description="Ringkasan barang, kondisi, dan lokasi"
        actions={
          canManage ? (
            <Button onClick={() => setEditing('new')}>
              <Plus className="size-4" aria-hidden="true" />
              Tambah barang
            </Button>
          ) : undefined
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Jenis barang"
          value={data?.items ?? '—'}
          icon={Package}
          color="blue"
          to="/inventory/items"
        />
        <StatCard title="Total unit" value={data?.quantity ?? '—'} icon={Boxes} color="violet" />
        <StatCard
          title="Perlu perbaikan"
          value={data ? damaged : '—'}
          icon={Wrench}
          color="rose"
          to="/inventory/items?condition=MAJOR_DAMAGE"
        />
        <StatCard
          title="Nilai perolehan"
          value={data ? formatRupiah(data.totalValue) : '—'}
          icon={Wallet}
          color="emerald"
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Kondisi barang</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-3">
            {(data?.byCondition ?? []).map((c) => (
              <div key={c.condition} className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">{CONDITION_LABEL[c.condition]}</div>
                <div className="text-xl font-semibold tabular-nums">{c.items}</div>
                <div className="text-xs text-muted-foreground">{c.quantity} unit</div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Per lokasi</CardTitle>
          </CardHeader>
          <CardContent>
            {(data?.byLocation ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada barang.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data!.byLocation.slice(0, 8).map((l) => (
                  <li key={l.locationId ?? 'none'} className="flex items-center gap-3 text-sm">
                    <span className="w-32 shrink-0 truncate">{l.name}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${(l.items / maxLoc) * 100}%` }}
                      />
                    </span>
                    <span className="w-10 text-right tabular-nums">{l.items}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Barang rusak terbaru</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={data?.damaged ?? []}
            columns={columns}
            getRowId={(i) => i.id}
            isLoading={isLoading}
            emptyMessage="Tidak ada barang rusak."
          />
        </CardContent>
      </Card>
      <ItemDialog item={editing} onClose={() => setEditing(null)} />
      <DisposeDialog target={disposing} onClose={() => setDisposing(null)} />
    </div>
  );
}
