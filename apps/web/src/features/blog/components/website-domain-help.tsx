import { Bell, Check, Globe, MousePointerClick, Send, Server, Settings2 } from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import type { SchoolDomainStatus } from '../use-website-domain';

const STEPS = [
  { title: 'Ajukan domain', text: 'Isi alamat domain lalu klik Ajukan.' },
  { title: 'Atur DNS', text: 'Tambahkan 1 pengaturan di tempat Anda membeli domain.' },
  { title: 'Diaktifkan', text: 'Admin SIAP Sekolah mengaktifkan, Anda dapat notifikasi.' },
] as const;

function stepIndex(status: SchoolDomainStatus): number {
  if (status === 'ACTIVE') return 3;
  if (status === 'NONE') return 0;
  return 1;
}

export function DomainProgress({ status }: { status: SchoolDomainStatus }) {
  const current = stepIndex(status);
  return (
    <ol className="grid gap-2 sm:grid-cols-3" aria-label="Tahapan domain website">
      {STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li
            key={step.title}
            className={cn(
              'flex items-start gap-3 rounded-xl border p-3',
              done && 'border-emerald-200 bg-emerald-50',
              active && 'border-primary/40 bg-primary/5',
            )}
            aria-current={active ? 'step' : undefined}
          >
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                done
                  ? 'bg-emerald-600 text-white'
                  : active
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground',
              )}
            >
              {done ? <Check className="size-4" aria-hidden="true" /> : i + 1}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">
                {step.title}
                {active && <span className="sr-only"> (tahap saat ini)</span>}
              </span>
              <span className="text-xs text-muted-foreground">{step.text}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function DomainExample({ domain, appDomain }: { domain: string | null; appDomain: string }) {
  const example = domain ?? 'www.namasekolahanda.sch.id';
  const isWww = example.startsWith('www.');
  const owned = example.replace(/^www\./, '');
  const items = [
    {
      icon: Send,
      title: 'Ajukan di halaman ini',
      body: (
        <>
          Ketik <code className="rounded bg-muted px-1">{example}</code> pada kolom{' '}
          <strong>Domain</strong>, lalu klik <strong>Ajukan Domain</strong>.
        </>
      ),
    },
    {
      icon: Settings2,
      title: 'Tambahkan 1 baris pengaturan DNS',
      body: (
        <>
          Masuk ke tempat Anda membeli domain (panel penyedia domain, cPanel, atau Cloudflare), buka
          menu <strong>DNS</strong> / <strong>Kelola DNS</strong>, lalu tambahkan:
          <span className="mt-2 block overflow-x-auto rounded-lg border bg-background">
            <span className="grid grid-cols-3 text-xs">
              <span className="border-b bg-muted/60 px-3 py-1.5 font-medium">Jenis / Type</span>
              <span className="border-b bg-muted/60 px-3 py-1.5 font-medium">Nama / Host</span>
              <span className="border-b bg-muted/60 px-3 py-1.5 font-medium">Isi / Target</span>
              <span className="px-3 py-2 font-mono">CNAME</span>
              <span className="px-3 py-2 font-mono break-all">{isWww ? 'www' : example}</span>
              <span className="px-3 py-2 font-mono break-all">{appDomain}</span>
            </span>
          </span>
          <span className="mt-1.5 block text-xs">
            Tidak paham bagian ini? Kirim saja tabel di atas ke orang yang mengurus domain sekolah,
            atau ke layanan pelanggan penyedia domain Anda.
          </span>
        </>
      ),
    },
    {
      icon: MousePointerClick,
      title: 'Cek DNS',
      body: (
        <>
          Tunggu sekitar 5–30 menit, lalu klik <strong>Cek DNS</strong>. Bila muncul “DNS sudah
          benar”, langkah Anda selesai.
        </>
      ),
    },
    {
      icon: Bell,
      title: 'Tunggu notifikasi',
      body: (
        <>
          Admin SIAP Sekolah memasang sertifikat keamanan (HTTPS) lalu mengaktifkan domain. Anda
          mendapat notifikasi di <strong>ikon lonceng</strong>, dan website bisa dibuka di{' '}
          <code className="rounded bg-muted px-1 break-all">https://{example}</code>.
        </>
      ),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Globe className="size-4" aria-hidden="true" />
          {domain ? 'Yang perlu Anda lakukan' : 'Contoh: cara memakai domain sekolah'}
        </CardTitle>
        <CardDescription>
          {domain ? (
            <>Ikuti langkah berikut untuk domain {example}.</>
          ) : (
            <>
              Misalnya sekolah Anda sudah membeli domain <strong>{owned}</strong>. Kami sarankan
              memakai alamat dengan <strong>www</strong> di depannya, yaitu{' '}
              <strong>{example}</strong>.
            </>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-4">
          {items.map((item, i) => (
            <li key={item.title} className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <item.icon className="size-4" aria-hidden="true" />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5 text-sm">
                <span className="font-medium">
                  {i + 1}. {item.title}
                </span>
                <span className="text-muted-foreground">{item.body}</span>
              </span>
            </li>
          ))}
        </ol>
        {!domain && (
          <p className="mt-4 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            Belum punya domain? Domain sekolah (mis. <code>.sch.id</code>) dibeli di penyedia domain
            dengan melampirkan dokumen sekolah. Setelah punya, kembali ke halaman ini. Tanpa domain
            sendiri pun website tetap bisa dibuka di alamat bawaan SIAP Sekolah.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function SelfHostedDomainInfo() {
  const host = window.location.hostname;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Server className="size-4" aria-hidden="true" />
          Domain diatur di server
        </CardTitle>
        <CardDescription>
          Website dan aplikasi ini sekarang memakai alamat{' '}
          <code className="rounded bg-muted px-1 break-all">{host}</code>.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="list-decimal space-y-3 pl-5 text-sm text-muted-foreground">
          <li>
            Di tempat Anda membeli domain, buka menu <strong>DNS</strong> lalu tambahkan record{' '}
            <strong>A</strong> yang mengarah ke IP server ini. Contoh: nama{' '}
            <code className="rounded bg-muted px-1">sim</code> untuk alamat{' '}
            <code className="rounded bg-muted px-1">sim.namasekolah.sch.id</code>.
          </li>
          <li>
            Tunggu sekitar 5–30 menit, lalu masuk ke server (SSH) dan jalankan:
            <code className="mt-2 block rounded-lg bg-muted px-3 py-2 font-mono text-xs break-all text-foreground">
              siap-sekolah domain sim.namasekolah.sch.id
            </code>
          </li>
          <li>
            Perintah itu membuat backup, mengganti alamat, dan menyiapkan HTTPS otomatis. Setelah
            selesai, buka website di alamat baru.
          </li>
        </ol>
      </CardContent>
    </Card>
  );
}
