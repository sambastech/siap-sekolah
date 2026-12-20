import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { useMe } from '@/features/auth/use-me';
import { listClassrooms } from '@/features/core/api';
import { api, apiDownload } from '@/lib/api';
import { MODULE_ORDER, MODULE_LABEL_MAP, PERMISSION_RECOMMENDS } from '../settings-constants';
import type { SystemUser, SystemRole, PermissionItem, SystemModule } from '../types';
import { useRoleColumns } from './use-role-columns';
import { useUserColumns } from './use-user-columns';

export function useSystemSettingsState() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canUsers = perms.has('system.user.manage');
  const canRoles = perms.has('system.role.manage');
  const canModules = perms.has('system.module.manage');
  const canLetterhead = perms.has('system.letterhead.manage');
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const defaultTab = canUsers
    ? 'users'
    : canRoles
      ? 'roles'
      : canModules
        ? 'modules'
        : 'letterhead';
  const tab =
    requestedTab === 'users' && canUsers
      ? 'users'
      : requestedTab === 'roles' && canRoles
        ? 'roles'
        : requestedTab === 'modules' && canModules
          ? 'modules'
          : requestedTab === 'branding' && canModules
            ? 'branding'
            : requestedTab === 'letterhead' && canLetterhead
              ? 'letterhead'
              : defaultTab;
  const setTab = useCallback(
    (next: string) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set('tab', next);
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );
  const {
    data: users = [],
    isLoading: loadingUsers,
    isFetching: fetchingUsers,
    error: usersError,
    refetch: refetchUsers,
  } = useQuery({
    queryKey: ['system', 'users'],
    queryFn: () => api.get<SystemUser[]>('/system/users'),
    enabled: canUsers,
  });
  const {
    data: roles = [],
    isLoading: loadingRoles,
    isFetching: fetchingRoles,
    error: rolesError,
    refetch: refetchRoles,
  } = useQuery({
    queryKey: ['system', 'roles'],
    queryFn: () => api.get<SystemRole[]>('/system/roles'),
    enabled: canRoles || canUsers,
  });
  const { data: allPerms = [] } = useQuery({
    queryKey: ['system', 'permissions'],
    queryFn: () => api.get<PermissionItem[]>('/system/permissions'),
    enabled: canRoles,
  });
  const { data: modules = [], isLoading: loadingMods } = useQuery({
    queryKey: ['system', 'modules'],
    queryFn: () => api.get<SystemModule[]>('/system/modules'),
    enabled: canModules,
  });
  const [userSheet, setUserSheet] = useState(false);
  const [editUser, setEditUser] = useState<SystemUser | null>(null);
  const [uEmail, setUEmail] = useState('');
  const [uName, setUName] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uStatus, setUStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [uRoleIds, setURoleIds] = useState<string[]>([]);
  const [uScopes, setUScopes] = useState<Record<string, string>>({});
  const [resetTarget, setResetTarget] = useState<SystemUser | null>(null);
  const [importUsersOpen, setImportUsersOpen] = useState(false);
  const [exportingUsers, setExportingUsers] = useState(false);
  const handleExportUsers = async () => {
    setExportingUsers(true);
    try {
      await apiDownload('/system/users/export', 'daftar-pengguna.xlsx');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengekspor data pengguna');
    } finally {
      setExportingUsers(false);
    }
  };
  const { data: classroomOptions = [] } = useQuery({
    queryKey: ['core', 'classrooms', 'scope-options'],
    queryFn: async () => (await listClassrooms({ pageSize: 100 })).data,
    enabled: canUsers && perms.has('core.classroom.read'),
  });
  const buildAssignments = () => {
    const roleIds: string[] = [];
    const assignments: { roleId: string; scopeType: 'CLASSROOM'; classroomId: string }[] = [];
    for (const id of uRoleIds) {
      const scope = uScopes[id] ?? 'SCHOOL';
      if (scope === 'SCHOOL') roleIds.push(id);
      else assignments.push({ roleId: id, scopeType: 'CLASSROOM', classroomId: scope });
    }
    return { roleIds, assignments };
  };
  const saveUserMut = useMutation({
    mutationFn: () =>
      editUser
        ? api.patch<SystemUser>(`/system/users/${editUser.id}`, {
            name: uName,
            status: uStatus,
            ...buildAssignments(),
          })
        : api.post<SystemUser>('/system/users', {
            email: uEmail,
            name: uName,
            password: uPassword || undefined,
            ...buildAssignments(),
          }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['system', 'users'] });
      void qc.invalidateQueries({ queryKey: ['system', 'roles'] });
      toast.success(editUser ? 'Pengguna diperbarui' : 'Pengguna ditambahkan');
      setUserSheet(false);
    },
  });
  const { reset: resetSaveUser } = saveUserMut;
  const openUserSheet = useCallback(
    (u: SystemUser | null) => {
      resetSaveUser();
      setEditUser(u);
      setUEmail(u?.email ?? '');
      setUName(u?.name ?? '');
      setUPassword('');
      setUStatus(u?.status ?? 'ACTIVE');
      setURoleIds(u?.roles.map((r) => r.id) ?? []);
      setUScopes(
        Object.fromEntries(
          (u?.roles ?? []).map((r) => [
            r.id,
            r.scopeType === 'CLASSROOM' && r.scopeId ? r.scopeId : 'SCHOOL',
          ]),
        ),
      );
      setUserSheet(true);
    },
    [resetSaveUser],
  );
  const [roleSheet, setRoleSheet] = useState(false);
  const [editRole, setEditRole] = useState<SystemRole | null>(null);
  const [rName, setRName] = useState('');
  const [rPerms, setRPerms] = useState<string[]>([]);
  const saveRoleMut = useMutation({
    mutationFn: () =>
      editRole
        ? api.patch<SystemRole>(`/system/roles/${editRole.id}`, {
            name: rName,
            permissions: rPerms,
          })
        : api.post<SystemRole>('/system/roles', { name: rName, permissions: rPerms }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['system', 'roles'] });
      void qc.invalidateQueries({ queryKey: ['system', 'users'] });
      toast.success(editRole ? 'Role diperbarui' : 'Role ditambahkan');
      setRoleSheet(false);
    },
  });
  const deleteRoleMut = useMutation({
    mutationFn: (id: string) => api.delete<void>(`/system/roles/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['system', 'roles'] });
      toast.success('Role dihapus');
    },
    onError: (err) => toast.error(err.message),
  });
  const { reset: resetSaveRole } = saveRoleMut;
  const { mutate: deleteRole } = deleteRoleMut;
  const openRoleSheet = useCallback(
    (r: SystemRole | null) => {
      resetSaveRole();
      setEditRole(r);
      setRName(r?.name ?? '');
      setRPerms(r?.permissions ?? []);
      setRoleSheet(true);
    },
    [resetSaveRole],
  );
  const currentUserId = me?.user.id;
  const userColumns = useUserColumns({ currentUserId, openUserSheet, setResetTarget });
  const roleColumns = useRoleColumns({ deleteRole, openRoleSheet });
  const permGroups = useMemo(() => {
    const byMod = new Map<string, PermissionItem[]>();
    for (const p of allPerms) {
      const groupKey = p.code.startsWith('system.') ? 'system' : p.moduleKey;
      const list = byMod.get(groupKey) ?? [];
      list.push(p);
      byMod.set(groupKey, list);
    }
    const keys = [
      ...MODULE_ORDER.filter((k) => byMod.has(k)),
      ...[...byMod.keys()].filter((k) => !MODULE_ORDER.includes(k)),
    ];
    return keys.map((key) => ({
      key,
      label: MODULE_LABEL_MAP[key] ?? key,
      items: byMod.get(key) ?? [],
    }));
  }, [allPerms]);
  const recommendedMissing = useMemo(() => {
    const selected = new Set(rPerms);
    const byCode = new Map(allPerms.map((p) => [p.code, p]));
    const missingCodes = new Set<string>();
    for (const code of rPerms) {
      for (const dep of PERMISSION_RECOMMENDS[code] ?? []) {
        if (!selected.has(dep) && byCode.has(dep)) missingCodes.add(dep);
      }
    }
    return [...missingCodes].map((code) => byCode.get(code)!);
  }, [rPerms, allPerms]);
  const toggleModMut = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) =>
      api.patch<SystemModule>(`/system/modules/${key}`, { enabled }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['system', 'modules'] });
      void qc.invalidateQueries({ queryKey: ['me'] });
      toast.success('Status modul diperbarui');
    },
    onError: (err) => toast.error(err.message),
  });

  return {
    qc,
    me,
    perms,
    canUsers,
    canRoles,
    canModules,
    canLetterhead,
    searchParams,
    requestedTab,
    defaultTab,
    tab,
    setTab,
    users,
    loadingUsers,
    fetchingUsers,
    usersError,
    refetchUsers,
    roles,
    loadingRoles,
    fetchingRoles,
    rolesError,
    refetchRoles,
    allPerms,
    modules,
    loadingMods,
    userSheet,
    setUserSheet,
    editUser,
    setEditUser,
    uEmail,
    setUEmail,
    uName,
    setUName,
    uPassword,
    setUPassword,
    uStatus,
    setUStatus,
    uRoleIds,
    setURoleIds,
    uScopes,
    setUScopes,
    resetTarget,
    setResetTarget,
    importUsersOpen,
    setImportUsersOpen,
    exportingUsers,
    setExportingUsers,
    handleExportUsers,
    classroomOptions,
    buildAssignments,
    saveUserMut,
    resetSaveUser,
    openUserSheet,
    roleSheet,
    setRoleSheet,
    editRole,
    setEditRole,
    rName,
    setRName,
    rPerms,
    setRPerms,
    saveRoleMut,
    deleteRoleMut,
    resetSaveRole,
    deleteRole,
    openRoleSheet,
    currentUserId,
    userColumns,
    roleColumns,
    permGroups,
    recommendedMissing,
    toggleModMut,
  };
}

export type SystemSettingsState = ReturnType<typeof useSystemSettingsState>;
