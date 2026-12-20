import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { PaginationBar } from '@/components/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePermission } from '@/features/auth/use-me';
import { formatDateId } from '@/features/core/types';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber } from '@/hooks/use-url-state';

import { usePklMutations, usePklOptions, usePklPartners, usePklPeriods } from '../hooks';
import type { PklPartner, PklPeriod } from '../types';

export function Component() {
  const canManage = usePermission('pkl.partner.manage');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [page, setPage] = useUrlNumber('page', 1);
  const [limit, setLimit] = useUrlNumber('size', 20);

  const [partnerDialog, setPartnerDialog] = useState(false);
  const [editPartner, setEditPartner] = useState<PklPartner | null>(null);
  const [pName, setPName] = useState('');
  const [pSector, setPSector] = useState('');
  const [pCity, setPCity] = useState('');
  const [pAddress, setPAddress] = useState('');
  const [pContactName, setPContactName] = useState('');
  const [pContactPhone, setPContactPhone] = useState('');
  const [pQuota, setPQuota] = useState('0');
  const [pActive, setPActive] = useState(true);

  const [periodDialog, setPeriodDialog] = useState(false);
  const [editPeriod, setEditPeriod] = useState<PklPeriod | null>(null);
  const [perAyId, setPerAyId] = useState('');
  const [perName, setPerName] = useState('');
  const [perStart, setPerStart] = useState('');
  const [perEnd, setPerEnd] = useState('');
  const [perActive, setPerActive] = useState(true);

  const { data: opts } = usePklOptions(canManage);
  const {
    data: partners,
    isLoading,
    isFetching,
    error,
    refetch,
  } = usePklPartners({
    search: debouncedSearch || undefined,
    page,
    limit,
  });
  const { data: periods } = usePklPeriods();
  const m = usePklMutations();

  const openPartnerForm = (item: PklPartner | null) => {
    setEditPartner(item);
    setPName(item?.name ?? '');
    setPSector(item?.sector ?? '');
    setPCity(item?.city ?? '');
    setPAddress(item?.address ?? '');
    setPContactName(item?.contactName ?? '');
    setPContactPhone(item?.contactPhone ?? '');
    setPQuota(String(item?.quota ?? 0));
    setPActive(item?.isActive ?? true);
    setPartnerDialog(true);
  };

  const openPeriodForm = (item: PklPeriod | null) => {
    setEditPeriod(item);
    setPerAyId(
      item?.academicYearId ??
        opts?.academicYears.find((a) => a.isActive)?.id ??
        opts?.academicYears[0]?.id ??
        '',
    );
    setPerName(item?.name ?? '');
    setPerStart(item ? item.startDate.slice(0, 10) : '');
    setPerEnd(item ? item.endDate.slice(0, 10) : '');
    setPerActive(item?.isActive ?? true);
    setPeriodDialog(true);
  };

  const partnerColumns = useMemo<DataTableColumn<PklPartner>[]>(
    () => [
      {
        id: 'name',
        header: 'Nama Mitra DUDI',
        mobile: 'title',
        hideable: false,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.name}</div>
            <div className="text-xs text-muted-foreground">{r.sector ?? 'Umum'}</div>
          </div>
        ),
      },
      { id: 'city', header: 'Kota', cell: (r) => r.city ?? '—' },
      {
        id: 'contact',
        header: 'Kontak',
        cell: (r) =>
          r.contactName ? `${r.contactName}${r.contactPhone ? ` (${r.contactPhone})` : ''}` : '—',
      },
      {
        id: 'quota',
        header: 'Kuota',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => (r.quota > 0 ? `${r.quota} siswa` : 'Bebas'),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (r) => (
          <Badge variant={r.isActive ? 'default' : 'secondary'}>
            {r.isActive ? 'Aktif' : 'Non-aktif'}
          </Badge>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Mitra DUDI & Periode PKL"
        description="Kelola daftar perusahaan/instansi mitra serta gelombang pelaksanaan PKL."
        actions={
          canManage && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => openPeriodForm(null)}>
                <Plus className="mr-1.5 size-4" />
                Tambah Periode
              </Button>
              <Button onClick={() => openPartnerForm(null)}>
                <Plus className="mr-1.5 size-4" />
                Tambah Mitra DUDI
              </Button>
            </div>
          )
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Periode / Gelombang PKL</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {periods?.map((p) => (
              <div
                key={p.id}
                className={`rounded-lg border p-3 ${canManage ? 'cursor-pointer hover:bg-muted/40' : ''}`}
                onClick={() => canManage && openPeriodForm(p)}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{p.name}</span>
                  <Badge variant={p.isActive ? 'default' : 'secondary'}>
                    {p.isActive ? 'Aktif' : 'Selesai'}
                  </Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {p.academicYear?.name} · {formatDateId(p.startDate)} – {formatDateId(p.endDate)}
                </div>
                <div className="mt-2 text-xs font-medium">
                  {p._count?.placements ?? 0} peserta terdaftar
                </div>
              </div>
            ))}
            {periods?.length === 0 && (
              <p className="text-sm text-muted-foreground">Belum ada periode PKL.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={partners?.items ?? []}
            columns={partnerColumns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            onRowClick={canManage ? openPartnerForm : undefined}
            emptyMessage="Belum ada mitra DUDI."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="pkl-partner-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Cari nama DUDI, bidang, atau kota..."
                />
              </FilterBar>
            }
          />
          {partners && (
            <PaginationBar
              page={partners.page}
              pageSize={partners.limit}
              total={partners.total}
              onPageChange={setPage}
              onPageSizeChange={(n) => {
                setLimit(n);
                setPage(1);
              }}
            />
          )}
        </CardContent>
      </Card>

      <Dialog open={partnerDialog} onOpenChange={setPartnerDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editPartner ? 'Edit Mitra DUDI' : 'Tambah Mitra DUDI'}</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const body = {
                name: pName,
                sector: pSector || undefined,
                city: pCity || undefined,
                address: pAddress || undefined,
                contactName: pContactName || undefined,
                contactPhone: pContactPhone || undefined,
                quota: Number(pQuota) || 0,
                isActive: pActive,
              };
              if (editPartner) {
                m.updatePartner.mutate(
                  { id: editPartner.id, body },
                  { onSuccess: () => setPartnerDialog(false) },
                );
              } else {
                m.createPartner.mutate(body, { onSuccess: () => setPartnerDialog(false) });
              }
            }}
          >
            <div>
              <Label>Nama Perusahaan / Instansi</Label>
              <Input value={pName} onChange={(e) => setPName(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Bidang Usaha</Label>
                <Input value={pSector} onChange={(e) => setPSector(e.target.value)} />
              </div>
              <div>
                <Label>Kota</Label>
                <Input value={pCity} onChange={(e) => setPCity(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Alamat</Label>
              <Input value={pAddress} onChange={(e) => setPAddress(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Nama Kontak / HRD</Label>
                <Input value={pContactName} onChange={(e) => setPContactName(e.target.value)} />
              </div>
              <div>
                <Label>No. Telepon</Label>
                <Input value={pContactPhone} onChange={(e) => setPContactPhone(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Kuota Siswa (0 = tidak dibatasi)</Label>
              <Input
                type="number"
                min={0}
                value={pQuota}
                onChange={(e) => setPQuota(e.target.value)}
              />
            </div>
            {editPartner && (
              <label
                htmlFor="partner-active"
                className="flex cursor-pointer items-center justify-between rounded-md border px-3 py-2"
              >
                <span className="text-sm font-medium">Mitra DUDI Aktif</span>
                <Checkbox
                  id="partner-active"
                  checked={pActive}
                  onCheckedChange={(v) => setPActive(v === true)}
                />
              </label>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPartnerDialog(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                disabled={m.createPartner.isPending || m.updatePartner.isPending}
              >
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={periodDialog} onOpenChange={setPeriodDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editPeriod ? 'Edit Periode PKL' : 'Tambah Periode PKL'}</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const body = {
                academicYearId: perAyId,
                name: perName,
                startDate: perStart,
                endDate: perEnd,
                isActive: perActive,
              };
              if (editPeriod) {
                m.updatePeriod.mutate(
                  { id: editPeriod.id, body },
                  { onSuccess: () => setPeriodDialog(false) },
                );
              } else {
                m.createPeriod.mutate(body, { onSuccess: () => setPeriodDialog(false) });
              }
            }}
          >
            <div>
              <Label>Tahun Ajaran</Label>
              <Select value={perAyId} onValueChange={setPerAyId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih tahun ajaran" />
                </SelectTrigger>
                <SelectContent>
                  {opts?.academicYears.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Nama Periode / Gelombang</Label>
              <Input
                value={perName}
                onChange={(e) => setPerName(e.target.value)}
                placeholder="Contoh: PKL Gelombang 1 2026/2027"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Tanggal Mulai</Label>
                <Input
                  type="date"
                  value={perStart}
                  onChange={(e) => setPerStart(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Tanggal Selesai</Label>
                <Input
                  type="date"
                  value={perEnd}
                  onChange={(e) => setPerEnd(e.target.value)}
                  required
                />
              </div>
            </div>
            {editPeriod && (
              <label
                htmlFor="period-active"
                className="flex cursor-pointer items-center justify-between rounded-md border px-3 py-2"
              >
                <span className="text-sm font-medium">Periode Aktif</span>
                <Checkbox
                  id="period-active"
                  checked={perActive}
                  onCheckedChange={(v) => setPerActive(v === true)}
                />
              </label>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPeriodDialog(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={m.createPeriod.isPending || m.updatePeriod.isPending}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
