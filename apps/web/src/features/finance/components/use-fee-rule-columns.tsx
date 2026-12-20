import { Pencil, Trash2 } from 'lucide-react';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { useMemo } from 'react';
import { toast } from 'sonner';
import { type DataTableColumn } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { useInstitutionTerms } from '@/features/auth/use-institution-terms';
import { formatRupiah } from '@/lib/format';
import { useDeleteFeeRule } from '../hooks';
import { type FeeRule } from '../types';
import type { Paginated } from '@/lib/api';

export function useFeeRuleColumns({
  canManage,
  rulesRes,
  setEditRule,
  setRuleSheet,
}: {
  canManage: boolean;
  rulesRes: Paginated<FeeRule> | undefined;
  setEditRule: React.Dispatch<React.SetStateAction<FeeRule | null>>;
  setRuleSheet: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const terms = useInstitutionTerms();

  const { mutate: deleteFeeRule } = useDeleteFeeRule();

  const showMajorColumn =
    terms.usesMajors ||
    (rulesRes?.data ?? []).some((r) => r.major !== null && r.major !== undefined);

  const feeRuleColumns = useMemo<DataTableColumn<FeeRule>[]>(() => {
    const cols: DataTableColumn<FeeRule>[] = [
      {
        id: 'feeType',
        header: 'Jenis biaya',
        sortValue: (r) => `${r.feeType.code} — ${r.feeType.name}`,
        className: 'font-medium',
        hideable: false,
        cell: (r) => `${r.feeType.code} — ${r.feeType.name}`,
      },
      {
        id: 'academicYear',
        header: 'Tahun ajaran',
        sortValue: (r) => r.academicYear.name,
        cell: (r) => r.academicYear.name,
      },
      {
        id: 'classroom',
        header: 'Kelas / Rombel',
        sortValue: (r) => r.classroom?.name ?? 'Semua',
        cell: (r) =>
          r.classroom ? (
            <Badge variant="secondary">{r.classroom.name}</Badge>
          ) : (
            <span className="text-muted-foreground">Semua</span>
          ),
      },
      {
        id: 'gradeLevel',
        header: 'Tingkat',
        sortValue: (r) => r.gradeLevel?.name ?? 'Semua',
        cell: (r) => r.gradeLevel?.name ?? 'Semua',
      },
      ...(showMajorColumn
        ? [
            {
              id: 'major',
              header: terms.major,
              sortValue: (r: FeeRule) => (r.major ? r.major.code : 'Semua'),
              cell: (r: FeeRule) => (r.major ? r.major.code : 'Semua'),
            },
          ]
        : []),
      {
        id: 'amount',
        header: 'Nominal',
        align: 'right',
        sortValue: (r) => Number(r.amount),
        className: 'font-medium tabular-nums',
        cell: (r) => formatRupiah(r.amount),
      },
    ];
    if (canManage) {
      cols.push({
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (r) => (
          <RowActions
            label="aturan tarif"
            items={[
              {
                label: 'Hapus',
                icon: Trash2,
                destructive: true,
                confirm: {
                  title: 'Hapus aturan tarif ini?',
                  description: 'Tagihan yang sudah dibuat tidak berubah.',
                  confirmLabel: 'Hapus',
                  destructive: true,
                },
                onSelect: () =>
                  deleteFeeRule(r.id, { onSuccess: () => toast.success('Aturan tarif dihapus') }),
              },
            ]}
          >
            <RowActionButton
              icon={Pencil}
              onClick={() => {
                setEditRule(r);
                setRuleSheet(true);
              }}
            >
              Ubah
            </RowActionButton>
          </RowActions>
        ),
      });
    }
    return cols;
  }, [canManage, deleteFeeRule, setEditRule, setRuleSheet, showMajorColumn, terms.major]);

  return feeRuleColumns;
}
