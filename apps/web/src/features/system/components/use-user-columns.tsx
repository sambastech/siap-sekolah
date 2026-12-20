import { KeyRound, Pencil } from 'lucide-react';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { useMemo } from 'react';
import { type DataTableColumn } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import type { SystemUser } from '../types';

export function useUserColumns({
  currentUserId,
  openUserSheet,
  setResetTarget,
}: {
  currentUserId: string | undefined;
  openUserSheet: (u: SystemUser | null) => void;
  setResetTarget: React.Dispatch<React.SetStateAction<SystemUser | null>>;
}) {
  const userColumns = useMemo<DataTableColumn<SystemUser>[]>(
    () => [
      {
        id: 'name',
        header: 'Nama',
        sortValue: (u) => u.name,
        className: 'font-medium',
        hideable: false,
        cell: (u) => u.name,
      },
      {
        id: 'email',
        mobile: 'full',
        header: 'Email',
        sortValue: (u) => u.email,
        cell: (u) => u.email,
      },
      {
        id: 'roles',
        mobile: 'full',
        header: 'Role',
        sortValue: (u) =>
          u.roles.map((r) => (r.scopeName ? `${r.name} · ${r.scopeName}` : r.name)).join(', '),
        cell: (u) => (
          <div className="flex flex-wrap gap-1">
            {u.roles.map((r) => (
              <Badge key={`${r.id}:${r.scopeId ?? ''}`} variant="outline">
                {r.scopeName ? `${r.name} · ${r.scopeName}` : r.name}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (u) => (u.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif'),
        cell: (u) => (
          <Badge variant={u.status === 'ACTIVE' ? 'secondary' : 'outline'}>
            {u.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (u) => (
          <RowActions
            label={u.name}
            items={[
              {
                label: 'Reset sandi',
                icon: KeyRound,
                hidden: u.userId === currentUserId,
                onSelect: () => setResetTarget(u),
              },
            ]}
          >
            <RowActionButton icon={Pencil} onClick={() => openUserSheet(u)}>
              Ubah
            </RowActionButton>
          </RowActions>
        ),
      },
    ],
    [currentUserId, openUserSheet, setResetTarget],
  );

  return userColumns;
}
