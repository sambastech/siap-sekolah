import { AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { SystemSettingsState } from './use-system-settings-state';

export function RoleFormDialog({ settings }: { settings: SystemSettingsState }) {
  const {
    editRole,
    permGroups,
    perms,
    rName,
    rPerms,
    recommendedMissing,
    roleSheet,
    saveRoleMut,
    setRName,
    setRPerms,
    setRoleSheet,
  } = settings;

  return (
    <Dialog open={roleSheet} onOpenChange={setRoleSheet}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editRole ? 'Ubah role' : 'Tambah role'}</DialogTitle>
          <DialogDescription>Pilih izin yang dimiliki role ini.</DialogDescription>
        </DialogHeader>
        <form
          id="sys-role-form"
          onSubmit={(e) => {
            e.preventDefault();
            saveRoleMut.mutate();
          }}
          className="flex flex-1 flex-col gap-4"
        >
          {saveRoleMut.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{saveRoleMut.error.message}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="sr-name">Nama role</Label>
            <Input id="sr-name" value={rName} onChange={(e) => setRName(e.target.value)} required />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Daftar izin ({rPerms.length} dipilih)</Label>
            <div className="flex max-h-96 flex-col gap-3 overflow-y-auto pr-1">
              {permGroups.map((grp) => {
                const allowedCodes = grp.items.filter((p) => perms.has(p.code)).map((p) => p.code);
                const selectedCount = grp.items.filter((p) => rPerms.includes(p.code)).length;
                const allAllowedChecked =
                  allowedCodes.length > 0 && allowedCodes.every((c) => rPerms.includes(c));

                return (
                  <div key={grp.key} className="rounded-md border">
                    <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold">{grp.label}</span>
                        <span className="text-2xs text-muted-foreground tabular-nums">
                          {selectedCount}/{grp.items.length}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        disabled={allowedCodes.length === 0}
                        onClick={() =>
                          setRPerms((prev) =>
                            allAllowedChecked
                              ? prev.filter((c) => !allowedCodes.includes(c))
                              : [...new Set([...prev, ...allowedCodes])],
                          )
                        }
                      >
                        {allAllowedChecked ? 'Kosongkan' : 'Pilih semua'}
                      </Button>
                    </div>
                    <div className="flex flex-col gap-2 p-3">
                      {grp.items.map((p) => {
                        const allowed = perms.has(p.code);
                        return (
                          <label
                            key={p.code}
                            title={!allowed ? 'Izin ini tidak dimiliki akun Anda' : undefined}
                            className="flex items-start gap-2 text-sm data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50"
                            data-disabled={!allowed}
                          >
                            <Checkbox
                              disabled={!allowed}
                              checked={rPerms.includes(p.code)}
                              onCheckedChange={(c) =>
                                setRPerms((prev) =>
                                  c === true ? [...prev, p.code] : prev.filter((x) => x !== p.code),
                                )
                              }
                            />
                            <span>
                              <span className="font-medium">{p.label}</span>
                              <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                                {p.code}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            {recommendedMissing.length > 0 && (
              <Alert className="border-amber-200 bg-amber-50/70 text-amber-950 *:data-[slot=alert-description]:text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200 dark:*:data-[slot=alert-description]:text-amber-300">
                <AlertCircle aria-hidden="true" />
                <AlertDescription className="flex flex-col gap-2">
                  <span>
                    Rekomendasi izin terkait yang sebaiknya ikut diaktifkan:{' '}
                    <strong className="font-medium">
                      {recommendedMissing.map((p) => p.label).join(', ')}
                    </strong>
                    .
                  </span>
                  {recommendedMissing.some((p) => perms.has(p.code)) && (
                    <div>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        className="border-amber-300 bg-background hover:bg-amber-100/60 dark:border-amber-800 dark:hover:bg-amber-900/40"
                        onClick={() =>
                          setRPerms((prev) => [
                            ...new Set([
                              ...prev,
                              ...recommendedMissing
                                .filter((p) => perms.has(p.code))
                                .map((p) => p.code),
                            ]),
                          ])
                        }
                      >
                        Tambahkan semua yang disarankan
                      </Button>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}
          </div>
        </form>
        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => setRoleSheet(false)}>
            Batal
          </Button>
          <Button type="submit" form="sys-role-form" disabled={saveRoleMut.isPending}>
            {saveRoleMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
