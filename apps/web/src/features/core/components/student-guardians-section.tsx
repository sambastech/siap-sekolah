import { AlertCircle, Loader2, Plus, Trash2 } from 'lucide-react';
import { useConfirm } from '@/hooks/use-confirm';
import { SearchableSelect } from '@/components/searchable-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RELATION_LABELS, type GuardianRelation } from '../types';
import type { StudentDetailState } from './use-student-detail-state';

export function StudentGuardiansSection({
  detail,
  canUpdate,
}: {
  detail: StudentDetailState;
  canUpdate: boolean;
}) {
  const confirm = useConfirm();
  const {
    availableGuardians,
    guardianId,
    handleLinkGuardian,
    handleUnlinkGuardian,
    linkMutation,
    relation,
    setGuardianId,
    setRelation,
    setShowLinkForm,
    showLinkForm,
    student,
    unlinkMutation,
  } = detail;
  if (!student) return null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Wali murid</h3>
        {canUpdate && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              linkMutation.reset();
              setShowLinkForm((v) => !v);
            }}
          >
            <Plus className="size-4" aria-hidden="true" />
            Tautkan wali
          </Button>
        )}
      </div>

      {showLinkForm && (
        <form
          onSubmit={handleLinkGuardian}
          className="flex flex-col gap-3 rounded-lg border bg-muted/20 p-3"
        >
          {linkMutation.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{linkMutation.error.message}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="link-guardian">Pilih wali murid</Label>
            <SearchableSelect
              id="link-guardian"
              value={guardianId}
              onValueChange={setGuardianId}
              options={availableGuardians.map((g) => ({
                value: g.id,
                label: g.name,
                description: g.phone ?? undefined,
              }))}
              placeholder="Pilih wali murid"
              searchPlaceholder="Cari nama atau nomor HP..."
              emptyMessage="Tidak ada wali tersedia."
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="link-relation">Hubungan</Label>
            <Select value={relation} onValueChange={(v) => setRelation(v as GuardianRelation)}>
              <SelectTrigger id="link-relation" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(['FATHER', 'MOTHER', 'GUARDIAN'] as const).map((r) => (
                  <SelectItem key={r} value={r}>
                    {RELATION_LABELS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowLinkForm(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" disabled={!guardianId || linkMutation.isPending}>
              {linkMutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Tautkan
            </Button>
          </div>
        </form>
      )}

      {student.guardians.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada wali murid tertaut.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {student.guardians.map((g) => (
            <li
              key={g.id}
              className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-medium">
                  <span className="truncate">{g.name}</span>
                  <Badge variant="outline">{RELATION_LABELS[g.relation]}</Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  {[g.phone, g.email].filter(Boolean).join(' · ') || 'Tanpa kontak'}
                </div>
              </div>
              {canUpdate && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Lepas wali ${g.name}`}
                  disabled={unlinkMutation.isPending}
                  onClick={() =>
                    void confirm({
                      title: `Lepas wali ${g.name} dari siswa ini?`,
                      description: 'Data wali murid tidak ikut terhapus.',
                      confirmLabel: 'Lepas wali',
                      destructive: true,
                    }).then((ok) => ok && handleUnlinkGuardian(g.id, g.name))
                  }
                >
                  <Trash2 className="size-4 text-muted-foreground" aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
