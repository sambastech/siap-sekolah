import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { api } from '@/lib/api';
import type { TeacherRow, ProvisionResult, TeacherOptions } from '../types';

export function TeacherAccountDialog({
  acctTarget,
  canManage,
  setAcctTarget,
}: {
  acctTarget: TeacherRow | null;
  canManage: boolean;
  setAcctTarget: React.Dispatch<React.SetStateAction<TeacherRow | null>>;
}) {
  const qc = useQueryClient();
  const [aEmail, setAEmail] = useState(acctTarget?.accountEmail ?? acctTarget?.email ?? '');

  const [aRoleIds, setARoleIds] = useState<string[]>(() => [
    ...new Set((acctTarget?.roles ?? []).map((r) => r.roleId)),
  ]);

  const [aScopes, setAScopes] = useState<Record<string, string>>(() => {
    const scopeMap: Record<string, string> = {};
    for (const r of acctTarget?.roles ?? []) {
      scopeMap[r.roleId] = r.scopeType === 'CLASSROOM' && r.classroomId ? r.classroomId : 'SCHOOL';
    }
    return scopeMap;
  });

  const [provisionRes, setProvisionRes] = useState<ProvisionResult | null>(null);

  const { data: options } = useQuery({
    queryKey: ['core', 'teachers', 'options'],
    queryFn: () => api.get<TeacherOptions>('/core/teachers/options'),
    enabled: canManage,
  });

  const provisionMut = useMutation({
    mutationFn: (payload: {
      teacherId: string;
      email: string;
      roleIds: string[];
      assignments: { roleId: string; scopeType: 'CLASSROOM'; classroomId: string }[];
    }) =>
      api.post<ProvisionResult>(`/core/teachers/${payload.teacherId}/provision-account`, {
        email: payload.email,
        roleIds: payload.roleIds,
        assignments: payload.assignments,
      }),
    onSuccess: (res) => {
      setProvisionRes(res);
      toast.success('Akun & role guru berhasil disimpan');
      void qc.invalidateQueries({ queryKey: ['core', 'teachers'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan akun & role guru');
    },
  });

  return (
    <Dialog open={!!acctTarget} onOpenChange={(o) => !o && setAcctTarget(null)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Akun &amp; Role — {acctTarget?.name}</DialogTitle>
          <DialogDescription>
            Tautkan akun login dan tetapkan role (misalnya Wali kelas beserta kelasnya).
          </DialogDescription>
        </DialogHeader>

        {provisionRes ? (
          <div className="flex flex-col gap-4">
            <Alert>
              <CheckCircle2 className="size-4 text-emerald-600" />
              <AlertTitle>Akun &amp; Role Tersimpan</AlertTitle>
              <AlertDescription className="space-y-1 text-sm">
                <p>
                  Email login: <strong>{provisionRes.email}</strong>
                </p>
                {provisionRes.temporaryPassword ? (
                  <p>
                    Sandi sementara:{' '}
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono font-semibold">
                      {provisionRes.temporaryPassword}
                    </code>{' '}
                    (wajib ganti saat login pertama).
                  </p>
                ) : (
                  <p>Akun sudah aktif sebelumnya; role &amp; cakupan kelas diperbarui.</p>
                )}
              </AlertDescription>
            </Alert>
            <DialogFooter>
              <Button type="button" onClick={() => setAcctTarget(null)}>
                Tutup
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!acctTarget) return;
              const roleMap = new Map((options?.roles ?? []).map((r) => [r.id, r]));
              const roleIds: string[] = [];
              const assignments: {
                roleId: string;
                scopeType: 'CLASSROOM';
                classroomId: string;
              }[] = [];
              for (const rid of aRoleIds) {
                const r = roleMap.get(rid);
                const sc = aScopes[rid] ?? 'SCHOOL';
                if (r?.classroomScopable && sc !== 'SCHOOL') {
                  assignments.push({ roleId: rid, scopeType: 'CLASSROOM', classroomId: sc });
                } else {
                  roleIds.push(rid);
                }
              }
              provisionMut.mutate({
                teacherId: acctTarget.id,
                email: aEmail.trim(),
                roleIds,
                assignments,
              });
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acct-email">Email Akun Login</Label>
              <Input
                id="acct-email"
                type="email"
                required
                disabled={!!acctTarget?.userId}
                value={aEmail}
                onChange={(e) => setAEmail(e.target.value)}
                placeholder="guru@sekolah.sch.id"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Role di Sekolah</Label>
              <div className="flex flex-col gap-2 rounded-lg border p-3">
                {(options?.roles ?? []).map((r) => {
                  const checked = aRoleIds.includes(r.id);
                  const scopeVal = aScopes[r.id] ?? 'SCHOOL';
                  return (
                    <div key={r.id} className="flex flex-col gap-1.5">
                      <label className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(c) => {
                            setARoleIds((prev) =>
                              c === true ? [...prev, r.id] : prev.filter((id) => id !== r.id),
                            );
                          }}
                        />
                        <span className="font-medium">{r.name}</span>
                      </label>
                      {checked && r.classroomScopable && (
                        <div className="pl-6">
                          <Select
                            value={scopeVal}
                            onValueChange={(v) => setAScopes((prev) => ({ ...prev, [r.id]: v }))}
                          >
                            <SelectTrigger className="h-8 w-full text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="SCHOOL">Semua kelas</SelectItem>
                              {(options?.classrooms ?? []).map((c) => (
                                <SelectItem key={c.id} value={c.id}>
                                  Kelas: {c.name}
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

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAcctTarget(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={provisionMut.isPending}>
                {provisionMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                Simpan Akun &amp; Role
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
