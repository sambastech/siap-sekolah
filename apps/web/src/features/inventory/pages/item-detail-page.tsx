import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';

import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/use-me';
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';

import { ConditionBadge } from '../components/condition-badge';
import { DisposeDialog } from '../components/dispose-dialog';
import { ItemDialog } from '../components/item-dialog';
import { useItem } from '../hooks';
import type { InventoryLog } from '../types';

const LOG_LABEL: Record<InventoryLog['type'], string> = {
  CREATE: 'Dicatat',
  UPDATE: 'Diubah',
  MOVE: 'Dipindah',
  CONDITION: 'Kondisi berubah',
  DISPOSE: 'Dihapus',
};

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value || '—'}</dd>
    </div>
  );
}

export function Component() {
  const { itemId } = useParams();
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const { data, error, refetch } = useItem(itemId);
  const [editing, setEditing] = useState(false);
  const [disposing, setDisposing] = useState(false);

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;
  const active = data?.status === 'ACTIVE';

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/inventory/items"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Daftar barang
      </Link>
      <PageHeader
        title={data?.name ?? 'Memuat...'}
        description={data?.code}
        actions={
          active ? (
            <div className="flex flex-wrap gap-2">
              {perms.has('inventory.item.dispose') && (
                <Button variant="outline" onClick={() => setDisposing(true)}>
                  <Trash2 className="size-4" aria-hidden="true" />
                  Hapus barang
                </Button>
              )}
              {perms.has('inventory.item.manage') && (
                <Button onClick={() => setEditing(true)}>
                  <Pencil className="size-4" aria-hidden="true" />
                  Ubah / pindah
                </Button>
              )}
            </div>
          ) : undefined
        }
      />
      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                Data barang
                {active ? (
                  <ConditionBadge condition={data.condition} />
                ) : (
                  <Badge variant="secondary">Dihapus</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-4">
                <Info label="Kategori" value={data.category} />
                <Info label="Lokasi" value={data.location?.name} />
                <Info label="Jumlah" value={`${data.quantity} ${data.unit}`} />
                <Info label="Sumber dana" value={data.fundingSource} />
                <Info
                  label="Tanggal perolehan"
                  value={data.acquiredAt ? formatDate(data.acquiredAt) : null}
                />
                <Info
                  label="Harga satuan"
                  value={data.acquisitionCost ? formatRupiah(data.acquisitionCost) : null}
                />
                <div className="col-span-2">
                  <Info label="Keterangan" value={data.note} />
                </div>
                {!active && (
                  <div className="col-span-2">
                    <Info
                      label={`Dihapus ${data.disposedAt ? formatDateTime(data.disposedAt) : ''}`}
                      value={data.disposalReason}
                    />
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Riwayat</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-4 border-l pl-4">
                {data.logs.map((l) => (
                  <li key={l.id} className="relative">
                    <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-primary" />
                    <div className="text-sm font-medium">
                      {LOG_LABEL[l.type]}
                      {l.fromValue || l.toValue ? (
                        <span className="font-normal text-muted-foreground">
                          {' '}
                          {l.fromValue ? `${l.fromValue} → ` : ''}
                          {l.toValue}
                        </span>
                      ) : null}
                    </div>
                    {l.note && <div className="text-sm text-muted-foreground">{l.note}</div>}
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(l.createdAt)}
                      {l.createdBy ? ` · ${l.createdBy}` : ''}
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      )}
      <ItemDialog item={editing && data ? data : null} onClose={() => setEditing(false)} />
      <DisposeDialog target={disposing && data ? data : null} onClose={() => setDisposing(false)} />
    </div>
  );
}
