import { Download, Plus, Upload } from 'lucide-react';

import { DataTable } from '@/components/data-table';

import { ExcelImportDialog } from '@/components/excel-import-dialog';

import { PageHeader } from '@/components/layout/page-header';

import { Button } from '@/components/ui/button';

import { Card, CardContent } from '@/components/ui/card';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { ResetPasswordDialog } from '../components/reset-password-dialog';

import { LetterheadTab } from '../components/letterhead-tab';
import { SchoolBrandingTab } from '../components/school-branding-tab';
import { ModulesTab } from '../components/modules-tab';
import { RoleFormDialog } from '../components/role-form-dialog';
import { useSystemSettingsState } from '../components/use-system-settings-state';
import { UserFormDialog } from '../components/user-form-dialog';

export function Component() {
  const settings = useSystemSettingsState();
  const {
    qc,
    canUsers,
    canRoles,
    canModules,
    canLetterhead,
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
    resetTarget,
    setResetTarget,
    importUsersOpen,
    setImportUsersOpen,
    exportingUsers,
    handleExportUsers,
    openUserSheet,
    openRoleSheet,
    userColumns,
    roleColumns,
  } = settings;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pengaturan sistem"
        description="Kelola pengguna sekolah, role & izin, modul aktif, identitas, dan kop surat"
        actions={
          tab === 'users' && canUsers ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleExportUsers()}
                disabled={exportingUsers}
              >
                <Download className="size-4" aria-hidden="true" />
                {exportingUsers ? 'Mengekspor...' : 'Export Excel'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setImportUsersOpen(true)}>
                <Upload className="size-4" aria-hidden="true" />
                Import Excel
              </Button>
              <Button type="button" onClick={() => openUserSheet(null)}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah pengguna
              </Button>
            </div>
          ) : tab === 'roles' && canRoles ? (
            <Button type="button" onClick={() => openRoleSheet(null)}>
              <Plus className="size-4" aria-hidden="true" />
              Tambah role
            </Button>
          ) : undefined
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          {canUsers && <TabsTrigger value="users">Pengguna</TabsTrigger>}
          {canRoles && <TabsTrigger value="roles">Role &amp; Izin</TabsTrigger>}
          {canModules && <TabsTrigger value="modules">Modul</TabsTrigger>}
          {canModules && <TabsTrigger value="branding">Identitas &amp; Tampilan</TabsTrigger>}
          {canLetterhead && <TabsTrigger value="letterhead">Kop Surat</TabsTrigger>}
        </TabsList>

        {canUsers && (
          <TabsContent value="users" className="mt-4">
            <Card>
              <CardContent className="pt-6 max-md:pt-0">
                <DataTable
                  data={users}
                  columns={userColumns}
                  getRowId={(u) => u.id}
                  isLoading={loadingUsers}
                  error={usersError}
                  onRetry={() => void refetchUsers()}
                  onRefresh={() => void refetchUsers()}
                  isRefreshing={fetchingUsers && !loadingUsers}
                  emptyMessage="Belum ada data pengguna."
                />
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canRoles && (
          <TabsContent value="roles" className="mt-4">
            <Card>
              <CardContent className="pt-6 max-md:pt-0">
                <DataTable
                  data={roles}
                  columns={roleColumns}
                  getRowId={(r) => r.id}
                  isLoading={loadingRoles}
                  error={rolesError}
                  onRetry={() => void refetchRoles()}
                  onRefresh={() => void refetchRoles()}
                  isRefreshing={fetchingRoles && !loadingRoles}
                  emptyMessage="Belum ada data role."
                />
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canModules && <ModulesTab settings={settings} />}

        {canModules && (
          <TabsContent value="branding" className="mt-4">
            <SchoolBrandingTab />
          </TabsContent>
        )}
        {canLetterhead && (
          <TabsContent value="letterhead" className="mt-4">
            <LetterheadTab />
          </TabsContent>
        )}
      </Tabs>

      <ResetPasswordDialog user={resetTarget} onClose={() => setResetTarget(null)} />

      <UserFormDialog settings={settings} />

      <RoleFormDialog settings={settings} />

      {canUsers && (
        <ExcelImportDialog
          open={importUsersOpen}
          onOpenChange={setImportUsersOpen}
          title="Import Pengguna / Staf (Excel)"
          description="Unggah file Excel (.xlsx) sesuai template untuk menambahkan banyak pengguna sekaligus. Pengguna baru wajib mengganti sandi saat login pertama."
          templatePath="/system/users/import/template"
          templateFilename="template-import-pengguna.xlsx"
          importPath="/system/users/import"
          onImported={() => {
            void qc.invalidateQueries({ queryKey: ['system', 'users'] });
            void qc.invalidateQueries({ queryKey: ['system', 'roles'] });
          }}
        />
      )}
    </div>
  );
}
