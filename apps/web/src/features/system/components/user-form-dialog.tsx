import { AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { isValidPassword, PASSWORD_HINT, PASSWORD_RULE_MESSAGE } from '@/lib/password';
import type { SystemSettingsState } from './use-system-settings-state';

export function UserFormDialog({ settings }: { settings: SystemSettingsState }) {
  const {
    classroomOptions,
    editUser,
    roles,
    saveUserMut,
    setUEmail,
    setUName,
    setUPassword,
    setURoleIds,
    setUScopes,
    setUStatus,
    setUserSheet,
    uEmail,
    uName,
    uPassword,
    uRoleIds,
    uScopes,
    uStatus,
    userSheet,
  } = settings;

  return (
    <Dialog open={userSheet} onOpenChange={setUserSheet}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editUser ? 'Ubah pengguna' : 'Tambah pengguna'}</DialogTitle>
          <DialogDescription>
            Atur identitas, status, dan role pengguna di sekolah ini.
          </DialogDescription>
        </DialogHeader>
        <form
          id="sys-user-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!editUser && !isValidPassword(uPassword)) {
              toast.error(PASSWORD_RULE_MESSAGE);
              return;
            }
            saveUserMut.mutate();
          }}
          className="flex flex-1 flex-col gap-4"
        >
          {saveUserMut.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{saveUserMut.error.message}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="su-email">Email</Label>
            <Input
              id="su-email"
              type="email"
              value={uEmail}
              onChange={(e) => setUEmail(e.target.value)}
              disabled={!!editUser}
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="su-name">Nama lengkap</Label>
            <Input id="su-name" value={uName} onChange={(e) => setUName(e.target.value)} required />
          </div>
          {!editUser && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="su-pass">Kata sandi awal</Label>
              <Input
                id="su-pass"
                type="password"
                autoComplete="new-password"
                value={uPassword}
                onChange={(e) => setUPassword(e.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground">{PASSWORD_HINT}</p>
            </div>
          )}
          {editUser && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="su-status">Status keanggotaan</Label>
              <Select value={uStatus} onValueChange={(v) => setUStatus(v as 'ACTIVE' | 'INACTIVE')}>
                <SelectTrigger id="su-status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Aktif</SelectItem>
                  <SelectItem value="INACTIVE">Nonaktif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label>Role</Label>
            <div className="flex flex-col gap-2 rounded-md border p-3">
              {roles.map((r) => {
                const checked = uRoleIds.includes(r.id);
                const options = new Map(classroomOptions.map((c) => [c.id, c.name]));
                for (const ur of editUser?.roles ?? []) {
                  if (ur.scopeId && ur.scopeName) options.set(ur.scopeId, ur.scopeName);
                }
                return (
                  <div key={r.id} className="flex flex-col gap-2">
                    <label className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(c) =>
                          setURoleIds((prev) =>
                            c === true ? [...prev, r.id] : prev.filter((id) => id !== r.id),
                          )
                        }
                      />
                      {r.name}
                    </label>
                    {checked && r.classroomScopable && (
                      <div className="ml-6 flex flex-col gap-1">
                        <Label
                          htmlFor={`su-scope-${r.id}`}
                          className="text-xs text-muted-foreground"
                        >
                          Berlaku untuk
                        </Label>
                        <Select
                          value={uScopes[r.id] ?? 'SCHOOL'}
                          onValueChange={(v) => setUScopes((prev) => ({ ...prev, [r.id]: v }))}
                        >
                          <SelectTrigger id={`su-scope-${r.id}`} className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="SCHOOL">Semua kelas</SelectItem>
                            {[...options].map(([id, name]) => (
                              <SelectItem key={id} value={id}>
                                Hanya kelas {name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </form>
        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => setUserSheet(false)}>
            Batal
          </Button>
          <Button type="submit" form="sys-user-form" disabled={saveUserMut.isPending}>
            {saveUserMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
