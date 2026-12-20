import { Pencil, Plus, Trash2 } from 'lucide-react';

import { RowActions, RowActionButton } from '@/components/row-actions';
import { FilterBar, FilterField } from '@/components/filter-bar';
import { useMemo, useState } from 'react';

import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';

import { PageHeader } from '@/components/layout/page-header';

import { SearchableSelect } from '@/components/searchable-select';

import { Badge } from '@/components/ui/badge';

import { Button } from '@/components/ui/button';

import { Card, CardContent } from '@/components/ui/card';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { useMe } from '@/features/auth/use-me';

import { useAcademicYears } from '@/features/core/hooks';

import { formatRupiah } from '@/lib/format';

import {
  useDeleteStudentDiscount,
  useDiscounts,
  useFeeRules,
  useFeeTypes,
  useStudentDiscounts,
} from '../hooks';

import {
  DISCOUNT_TYPE_LABELS,
  RECURRENCE_LABELS,
  type Discount,
  type FeeRule,
  type FeeType,
  type StudentDiscount,
} from '../types';
import { ALL } from '@/lib/select-values';
import { DiscountSheet } from '../components/discount-sheet';
import { FeeRuleSheet } from '../components/fee-rule-sheet';
import { FeeTypeSheet } from '../components/fee-type-sheet';
import { StudentDiscountSheet } from '../components/student-discount-sheet';
import { useFeeRuleColumns } from '../components/use-fee-rule-columns';

const CREATE_LABEL: Record<string, string> = {
  'fee-types': 'Tambah jenis biaya',
  rules: 'Tambah tarif',
  discounts: 'Tambah diskon',
  'student-discounts': 'Beri diskon siswa',
};

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canManage = perms.has('finance.fee_type.manage');
  const canReadYears = perms.has('core.classroom.read');

  const [tab, setTab] = useState('fee-types');
  const [yearFilter, setYearFilter] = useState(ALL);

  const [ftSheet, setFtSheet] = useState(false);
  const [editFt, setEditFt] = useState<FeeType | null>(null);
  const [ruleSheet, setRuleSheet] = useState(false);
  const [editRule, setEditRule] = useState<FeeRule | null>(null);
  const [discSheet, setDiscSheet] = useState(false);
  const [editDisc, setEditDisc] = useState<Discount | null>(null);
  const [sdSheet, setSdSheet] = useState(false);

  const { data: yearsRes } = useAcademicYears({ page: 1, pageSize: 100 }, canReadYears);
  const activeYearId =
    (yearsRes?.data ?? []).find((y) => y.isActive)?.id ?? yearsRes?.data[0]?.id ?? '';

  const {
    data: feeTypesRes,
    isLoading: loadingFt,
    isFetching: fetchingFt,
    error: errorFt,
    refetch: refetchFt,
  } = useFeeTypes({ page: 1, pageSize: 100 });
  const {
    data: rulesRes,
    isLoading: loadingRules,
    isFetching: fetchingRules,
    error: errorRules,
    refetch: refetchRules,
  } = useFeeRules({
    page: 1,
    pageSize: 100,
    academicYearId: yearFilter !== ALL ? yearFilter : undefined,
  });
  const {
    data: discountsRes,
    isLoading: loadingDisc,
    isFetching: fetchingDisc,
    error: errorDisc,
    refetch: refetchDisc,
  } = useDiscounts({ page: 1, pageSize: 100 });
  const {
    data: sdRes,
    isLoading: loadingSd,
    isFetching: fetchingSd,
    error: errorSd,
    refetch: refetchSd,
  } = useStudentDiscounts({ page: 1, pageSize: 100 });
  const { mutate: deleteStudentDiscount } = useDeleteStudentDiscount();

  const feeTypeColumns = useMemo<DataTableColumn<FeeType>[]>(() => {
    const cols: DataTableColumn<FeeType>[] = [
      {
        id: 'code',
        header: 'Kode',
        sortValue: (ft) => ft.code,
        className: 'font-mono text-xs',
        hideable: false,
        cell: (ft) => ft.code,
      },
      {
        id: 'name',
        mobile: 'title',
        header: 'Nama',
        sortValue: (ft) => ft.name,
        className: 'font-medium',
        hideable: false,
        cell: (ft) => ft.name,
      },
      {
        id: 'recurrence',
        header: 'Periode',
        sortValue: (ft) => RECURRENCE_LABELS[ft.recurrence],
        cell: (ft) => RECURRENCE_LABELS[ft.recurrence],
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (ft) => (ft.isActive ? 'Aktif' : 'Nonaktif'),
        cell: (ft) => (
          <Badge variant={ft.isActive ? 'secondary' : 'outline'}>
            {ft.isActive ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
    ];
    if (canManage) {
      cols.push({
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (ft) => (
          <RowActions label={ft.name}>
            <RowActionButton
              icon={Pencil}
              onClick={() => {
                setEditFt(ft);
                setFtSheet(true);
              }}
            >
              Ubah
            </RowActionButton>
          </RowActions>
        ),
      });
    }
    return cols;
  }, [canManage]);
  const feeRuleColumns = useFeeRuleColumns({ canManage, rulesRes, setEditRule, setRuleSheet });

  const discountColumns = useMemo<DataTableColumn<Discount>[]>(() => {
    const cols: DataTableColumn<Discount>[] = [
      {
        id: 'name',
        mobile: 'title',
        header: 'Nama diskon',
        sortValue: (d) => d.name,
        className: 'font-medium',
        hideable: false,
        cell: (d) => d.name,
      },
      {
        id: 'type',
        header: 'Tipe',
        sortValue: (d) => DISCOUNT_TYPE_LABELS[d.type],
        cell: (d) => DISCOUNT_TYPE_LABELS[d.type],
      },
      {
        id: 'value',
        header: 'Nilai',
        align: 'right',
        sortValue: (d) => Number(d.value),
        className: 'font-medium tabular-nums',
        cell: (d) => (d.type === 'PERCENT' ? `${Number(d.value)}%` : formatRupiah(d.value)),
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (d) => (d.isActive ? 'Aktif' : 'Nonaktif'),
        cell: (d) => (
          <Badge variant={d.isActive ? 'secondary' : 'outline'}>
            {d.isActive ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
    ];
    if (canManage) {
      cols.push({
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (d) => (
          <RowActions label={d.name}>
            <RowActionButton
              icon={Pencil}
              onClick={() => {
                setEditDisc(d);
                setDiscSheet(true);
              }}
            >
              Ubah
            </RowActionButton>
          </RowActions>
        ),
      });
    }
    return cols;
  }, [canManage]);

  const studentDiscountColumns = useMemo<DataTableColumn<StudentDiscount>[]>(() => {
    const cols: DataTableColumn<StudentDiscount>[] = [
      {
        id: 'student',
        header: 'Siswa',
        sortValue: (sd) => `${sd.student.nis} — ${sd.student.name}`,
        className: 'font-medium',
        hideable: false,
        cell: (sd) => `${sd.student.nis} — ${sd.student.name}`,
      },
      {
        id: 'discount',
        header: 'Diskon',
        sortValue: (sd) => sd.discount.name,
        cell: (sd) => (
          <>
            {sd.discount.name} (
            {sd.discount.type === 'PERCENT'
              ? `${Number(sd.discount.value)}%`
              : formatRupiah(sd.discount.value)}
            )
          </>
        ),
      },
      {
        id: 'feeType',
        header: 'Jenis biaya',
        sortValue: (sd) => (sd.feeType ? sd.feeType.name : 'Semua biaya'),
        cell: (sd) => (sd.feeType ? sd.feeType.name : 'Semua biaya'),
      },
      {
        id: 'academicYear',
        header: 'Tahun ajaran',
        sortValue: (sd) => sd.academicYear.name,
        cell: (sd) => sd.academicYear.name,
      },
    ];
    if (canManage) {
      cols.push({
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (sd) => (
          <RowActions
            label={sd.student.name}
            items={[
              {
                label: 'Hapus',
                icon: Trash2,
                destructive: true,
                confirm: {
                  title: `Hapus diskon untuk ${sd.student.name}?`,
                  description: 'Tagihan yang sudah dibuat tidak berubah.',
                  confirmLabel: 'Hapus',
                  destructive: true,
                },
                onSelect: () =>
                  deleteStudentDiscount(sd.id, {
                    onSuccess: () => toast.success('Diskon siswa dihapus'),
                  }),
              },
            ]}
          />
        ),
      });
    }
    return cols;
  }, [canManage, deleteStudentDiscount]);

  const openCreate = () => {
    if (tab === 'fee-types') {
      setEditFt(null);
      setFtSheet(true);
    } else if (tab === 'rules') {
      setEditRule(null);
      setRuleSheet(true);
    } else if (tab === 'discounts') {
      setEditDisc(null);
      setDiscSheet(true);
    } else {
      setSdSheet(true);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Jenis biaya"
        description="Kelola jenis biaya, tarif per tahun ajaran, dan diskon siswa"
        actions={
          canManage ? (
            <Button type="button" onClick={openCreate}>
              <Plus className="size-4" aria-hidden="true" />
              {CREATE_LABEL[tab]}
            </Button>
          ) : undefined
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="fee-types">Jenis Biaya</TabsTrigger>
          <TabsTrigger value="rules">Aturan Tarif</TabsTrigger>
          <TabsTrigger value="discounts">Diskon</TabsTrigger>
          <TabsTrigger value="student-discounts">Diskon Siswa</TabsTrigger>
        </TabsList>

        <TabsContent value="fee-types" className="mt-4">
          <Card>
            <CardContent className="pt-6 max-md:pt-0">
              <DataTable
                data={feeTypesRes?.data ?? []}
                columns={feeTypeColumns}
                getRowId={(ft) => ft.id}
                isLoading={loadingFt}
                error={errorFt}
                onRetry={() => void refetchFt()}
                onRefresh={() => void refetchFt()}
                isRefreshing={fetchingFt && !loadingFt}
                emptyAction={
                  canManage ? (
                    <Button type="button" size="sm" onClick={openCreate}>
                      <Plus className="size-4" aria-hidden="true" />
                      Tambah jenis biaya
                    </Button>
                  ) : undefined
                }
                emptyMessage="Belum ada jenis biaya."
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rules" className="mt-4">
          <Card>
            <CardContent className="pt-6 max-md:pt-0">
              <DataTable
                data={rulesRes?.data ?? []}
                columns={feeRuleColumns}
                getRowId={(r) => r.id}
                isLoading={loadingRules}
                error={errorRules}
                onRetry={() => void refetchRules()}
                onRefresh={() => void refetchRules()}
                isRefreshing={fetchingRules && !loadingRules}
                hasActiveFilters={canReadYears && yearFilter !== ALL}
                onResetFilters={() => setYearFilter(ALL)}
                emptyAction={
                  canManage ? (
                    <Button type="button" size="sm" onClick={openCreate}>
                      <Plus className="size-4" aria-hidden="true" />
                      Tambah aturan tarif
                    </Button>
                  ) : undefined
                }
                emptyMessage="Belum ada aturan tarif."
                emptyFilteredMessage="Belum ada aturan tarif yang sesuai filter."
                toolbar={
                  canReadYears ? (
                    <FilterBar>
                      <FilterField id="rules-year-filter" label="Tahun ajaran">
                        <SearchableSelect
                          id="rules-year-filter"
                          value={yearFilter}
                          onValueChange={setYearFilter}
                          placeholder="Semua tahun ajaran"
                          searchPlaceholder="Cari tahun ajaran..."
                          options={[
                            { value: ALL, label: 'Semua tahun ajaran' },
                            ...(yearsRes?.data ?? []).map((y) => ({ value: y.id, label: y.name })),
                          ]}
                        />
                      </FilterField>
                    </FilterBar>
                  ) : undefined
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="discounts" className="mt-4">
          <Card>
            <CardContent className="pt-6 max-md:pt-0">
              <DataTable
                data={discountsRes?.data ?? []}
                columns={discountColumns}
                getRowId={(d) => d.id}
                isLoading={loadingDisc}
                error={errorDisc}
                onRetry={() => void refetchDisc()}
                onRefresh={() => void refetchDisc()}
                isRefreshing={fetchingDisc && !loadingDisc}
                emptyMessage="Belum ada master diskon."
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="student-discounts" className="mt-4">
          <Card>
            <CardContent className="pt-6 max-md:pt-0">
              <DataTable
                data={sdRes?.data ?? []}
                columns={studentDiscountColumns}
                getRowId={(sd) => sd.id}
                isLoading={loadingSd}
                error={errorSd}
                onRetry={() => void refetchSd()}
                onRefresh={() => void refetchSd()}
                isRefreshing={fetchingSd && !loadingSd}
                emptyMessage="Belum ada diskon yang diberikan ke siswa."
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <FeeTypeSheet open={ftSheet} onOpenChange={setFtSheet} item={editFt} />
      <FeeRuleSheet
        open={ruleSheet}
        onOpenChange={setRuleSheet}
        item={editRule}
        defaultYearId={activeYearId}
      />
      <DiscountSheet open={discSheet} onOpenChange={setDiscSheet} item={editDisc} />
      <StudentDiscountSheet open={sdSheet} onOpenChange={setSdSheet} defaultYearId={activeYearId} />
    </div>
  );
}
