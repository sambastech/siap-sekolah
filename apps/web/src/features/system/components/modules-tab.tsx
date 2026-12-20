import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TabsContent } from '@/components/ui/tabs';
import type { SystemSettingsState } from './use-system-settings-state';

export function ModulesTab({ settings }: { settings: SystemSettingsState }) {
  const { loadingMods, modules, toggleModMut } = settings;

  return (
    <TabsContent value="modules" className="mt-4">
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          {loadingMods ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <div className="flex flex-col gap-3">
              {modules.map((m) => (
                <div
                  key={m.key}
                  className="flex items-center justify-between gap-4 rounded-lg border p-4"
                >
                  <div>
                    <div className="flex items-center gap-2 font-semibold">
                      <span>{m.name}</span>
                      <Badge variant={m.subscribed ? 'secondary' : 'outline'}>
                        {m.subscribed ? 'Tersedia' : 'Terkunci'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">Kode modul: {m.key}</p>
                  </div>
                  <Button
                    type="button"
                    variant={m.enabled ? 'outline' : 'default'}
                    size="sm"
                    disabled={
                      toggleModMut.isPending || m.key === 'core' || (!m.enabled && !m.subscribed)
                    }
                    onClick={() => toggleModMut.mutate({ key: m.key, enabled: !m.enabled })}
                  >
                    {m.key === 'core' ? 'Selalu aktif' : m.enabled ? 'Nonaktifkan' : 'Aktifkan'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </TabsContent>
  );
}
