import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDateTimeWib } from '@/features/core/types';
import {
  type AuditLogItem,
  buildDiffRows,
  formatJson,
  getActionLabel,
  getEntityLabel,
} from '../audit-labels';

export function AuditDetailDialog({
  item,
  timezone,
  schoolName,
  onClose,
}: {
  item: AuditLogItem | null;
  timezone?: string;
  schoolName?: string;
  onClose: () => void;
}) {
  const diffRows = item ? buildDiffRows(item.before, item.after) : [];
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{item ? getActionLabel(item.action) : 'Detail Log Audit'}</DialogTitle>
          <DialogDescription>
            {item ? `${item.action} • ${formatDateTimeWib(item.createdAt, timezone)}` : ''}
          </DialogDescription>
        </DialogHeader>
        {item && (
          <div className="flex min-w-0 flex-col gap-4">
            <div className="rounded-md border bg-muted/30 p-3 text-sm">
              <p>
                <strong>{item.user ? item.user.name : 'Sistem'}</strong> melakukan aktivitas{' '}
                <strong>{getActionLabel(item.action).toLowerCase()}</strong> pada data{' '}
                <strong>{getEntityLabel(item.entity)}</strong>.
              </p>
              <div className="mt-2 grid grid-cols-1 gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
                {schoolName && <div className="min-w-0 sm:col-span-2">Sekolah: {schoolName}</div>}
                <div className="min-w-0 break-words">
                  Pelaku: {item.user ? `${item.user.name} (${item.user.email})` : 'Sistem'}
                </div>
                <div className="min-w-0">
                  IP: <span className="font-mono">{item.ip ?? '—'}</span>
                </div>
                <div className="min-w-0">Lokasi: {item.location ?? '—'}</div>
                <div className="min-w-0">Perangkat: {item.device ?? '—'}</div>
                <div className="min-w-0 break-all sm:col-span-2">
                  User agent: <span className="font-mono">{item.userAgent ?? '—'}</span>
                </div>
                <div className="min-w-0">
                  Entitas: <span className="font-mono">{item.entity}</span>
                </div>
                <div className="min-w-0 break-all">
                  ID Entitas: <span className="font-mono">{item.entityId ?? '—'}</span>
                </div>
              </div>
            </div>

            <Tabs defaultValue="readable" className="min-w-0">
              <TabsList>
                <TabsTrigger value="readable">Ringkasan (Mudah Dibaca)</TabsTrigger>
                <TabsTrigger value="raw">Data Teknis (Raw JSON)</TabsTrigger>
              </TabsList>

              <TabsContent value="readable" className="mt-3 min-w-0">
                {diffRows.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Tidak ada rincian perubahan data untuk aktivitas ini.
                  </p>
                ) : (
                  <div className="max-h-80 overflow-auto rounded-md border">
                    <table className="w-full table-fixed text-left text-xs">
                      <thead className="border-b bg-muted/50 text-muted-foreground">
                        <tr>
                          <th className="w-1/4 px-3 py-2 font-medium">Kolom / Data</th>
                          <th className="w-[37.5%] px-3 py-2 font-medium">Sebelum</th>
                          <th className="w-[37.5%] px-3 py-2 font-medium">Sesudah</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {diffRows.map((d) => (
                          <tr
                            key={d.key}
                            className={d.changed ? 'bg-amber-50/60 dark:bg-amber-950/20' : ''}
                          >
                            <td className="px-3 py-2 align-top font-medium break-words">
                              {d.label}
                            </td>
                            <td className="px-3 py-2 align-top break-words text-muted-foreground">
                              {d.beforeVal}
                            </td>
                            <td className="px-3 py-2 align-top font-medium break-words">
                              {d.afterVal}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="raw" className="mt-3 min-w-0">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground">Sebelum (Before)</Label>
                    <pre className="max-h-80 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
                      {formatJson(item.before)}
                    </pre>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground">Sesudah (After)</Label>
                    <pre className="max-h-80 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
                      {formatJson(item.after)}
                    </pre>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
