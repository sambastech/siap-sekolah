import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import { CheckCircle2, PlugZap, Send, WifiOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { errorText } from '@/lib/error-text';

import { SaPageHeader } from '../components/sa-ui';
import { SaWaOutboxTab } from '../components/sa-wa-outbox-tab';
import { SaWaTemplatesTab } from '../components/sa-wa-templates-tab';
import { saApi } from '../sa-api';
import type { SaWaConnectionStatus } from '../sa-types';

export function SaWhatsappPage({ saPath }: { saPath: string }) {
  const qc = useQueryClient();
  const [connStatus, setConnStatus] = useState<SaWaConnectionStatus | null>(null);
  const [testPhone, setTestPhone] = useState('');
  const [testMessage, setTestMessage] = useState('');

  const checkConnMutation = useMutation({
    mutationFn: () => saApi.post<SaWaConnectionStatus>(saPath, '/whatsapp/check-connection'),
    onSuccess: (res) => {
      setConnStatus(res);
      if (res.ok) toast.success(res.detail);
      else toast.error(res.detail);
    },
    onError: (err) => toast.error(errorText(err, 'Gagal memeriksa koneksi Fonnte')),
  });

  const testSendMutation = useMutation({
    mutationFn: () =>
      saApi.post<{ ok: true; mode: string; phone: string }>(saPath, '/whatsapp/test', {
        phone: testPhone.trim(),
        ...(testMessage.trim() ? { message: testMessage.trim() } : {}),
      }),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'wa-outbox'] });
      toast.success(`Pesan uji terkirim ke ${res.phone} (mode: ${res.mode})`);
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mengirim pesan uji WhatsApp')),
  });

  return (
    <div className="space-y-5">
      <SaPageHeader
        title="WhatsApp & Template Global"
        description="Uji koneksi Fonnte, sunting 7 template pesan operasional, dan pantau antrean pengiriman outbox."
      />

      <Tabs defaultValue="gateway" className="space-y-4">
        <TabsList className="border border-slate-200 bg-white p-1">
          <TabsTrigger value="gateway">Gateway Fonnte</TabsTrigger>
          <TabsTrigger value="templates">Template Pesan Global</TabsTrigger>
          <TabsTrigger value="outbox">Antrean Outbox WA</TabsTrigger>
        </TabsList>

        <TabsContent value="gateway">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border-slate-200 bg-white">
              <CardHeader>
                <CardTitle className="text-base">Status Koneksi Gateway</CardTitle>
                <CardDescription>
                  Periksa status perangkat WhatsApp Fonnte dari token server aktif.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  className="bg-indigo-600 text-white hover:bg-indigo-700"
                  disabled={checkConnMutation.isPending}
                  onClick={() => checkConnMutation.mutate()}
                >
                  <PlugZap className="size-4" />
                  {checkConnMutation.isPending ? 'Memeriksa...' : 'Cek Koneksi Fonnte'}
                </Button>

                {connStatus && (
                  <div
                    className={cn(
                      'rounded-lg border p-3.5 text-xs',
                      connStatus.ok
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-rose-200 bg-rose-50 text-rose-900',
                    )}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      {connStatus.ok ? (
                        <CheckCircle2 className="size-4 text-emerald-600" />
                      ) : (
                        <WifiOff className="size-4 text-rose-600" />
                      )}
                      <span>{connStatus.detail}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge variant="outline">Mode: {connStatus.mode}</Badge>
                      <Badge variant="outline">
                        Token: {connStatus.configured ? 'Terpasang' : 'Belum Diatur'}
                      </Badge>
                      <Badge variant="outline">
                        Sakelar Gateway: {connStatus.enabled ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white">
              <CardHeader>
                <CardTitle className="text-base">Kirim Pesan Uji Coba</CardTitle>
                <CardDescription>
                  Kirim pesan tes langsung ke nomor WhatsApp untuk memastikan pengiriman lancar.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    testSendMutation.mutate();
                  }}
                  className="space-y-3"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="wa-test-phone">Nomor WhatsApp Tujuan</Label>
                    <Input
                      id="wa-test-phone"
                      value={testPhone}
                      onChange={(e) => setTestPhone(e.target.value)}
                      placeholder="0812xxxxxxxx atau 62812xxxxxxxx"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wa-test-msg">Isi Pesan (Opsional)</Label>
                    <Textarea
                      id="wa-test-msg"
                      rows={3}
                      value={testMessage}
                      onChange={(e) => setTestMessage(e.target.value)}
                      placeholder="Kosongkan untuk memakai pesan tes standar dari sistem"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={testSendMutation.isPending}
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <Send className="size-4" />
                    {testSendMutation.isPending ? 'Mengirim...' : 'Kirim Pesan Uji'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="templates">
          <SaWaTemplatesTab saPath={saPath} />
        </TabsContent>

        <TabsContent value="outbox">
          <SaWaOutboxTab saPath={saPath} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
