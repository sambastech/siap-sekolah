import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  Trophy,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { WebsiteConfig } from '../types';

function formatWaLink(rawPhone: string | undefined, schoolName: string): string | null {
  if (!rawPhone) return null;
  let digits = rawPhone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('620')) digits = `62${digits.slice(3)}`;
  else if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  const text = encodeURIComponent(
    `Halo Admin ${schoolName}, saya ingin bertanya informasi sekolah.`,
  );
  return `https://wa.me/${digits}?text=${text}`;
}

export function SchoolExtracurricularsSection({
  schoolName,
  website,
}: {
  schoolName: string;
  website: WebsiteConfig;
}) {
  const items = website.extracurriculars ?? [];
  if (items.length === 0) return null;

  return (
    <section
      id="ekstrakurikuler"
      aria-labelledby="ekskul-heading"
      className="scroll-mt-24 border-t bg-background py-14 md:py-20"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-7 px-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
            <Trophy className="size-3.5" aria-hidden="true" />
            <span>Pengembangan Diri &amp; Fasilitas</span>
          </div>
          <h2
            id="ekskul-heading"
            className="mt-1.5 text-2xl font-bold tracking-tight text-balance sm:text-3xl"
          >
            Ekstrakurikuler &amp; Sarana {schoolName}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <div
              key={`${item.name}-${idx}`}
              className="flex flex-col gap-2.5 rounded-2xl border bg-card p-5 shadow-xs transition-colors hover:border-primary/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  <Sparkles className="size-3" aria-hidden="true" />
                  {item.category || 'Ekstrakurikuler'}
                </span>
                {item.schedule && (
                  <span className="text-xs font-medium text-muted-foreground">{item.schedule}</span>
                )}
              </div>
              <h3 className="text-base font-bold text-foreground">{item.name}</h3>
              {item.description && (
                <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SchoolContactBar({
  schoolName,
  website,
}: {
  schoolName: string;
  website: WebsiteConfig;
}) {
  const waHref = formatWaLink(website.whatsapp || website.phone, schoolName);
  const socials = [
    { key: 'Instagram', url: website.socialLinks?.instagram },
    { key: 'Facebook', url: website.socialLinks?.facebook },
    { key: 'TikTok', url: website.socialLinks?.tiktok },
    { key: 'YouTube', url: website.socialLinks?.youtube },
  ].filter((s): s is { key: string; url: string } => Boolean(s.url));

  const hasAny =
    website.address ||
    website.phone ||
    website.email ||
    website.operationalHours ||
    waHref ||
    socials.length > 0;
  if (!hasAny) return null;

  return (
    <section
      id="kontak"
      aria-labelledby="school-contact-heading"
      className="scroll-mt-24 border-t bg-card py-14"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-xs font-semibold tracking-widest text-primary uppercase">
              Hubungi Kami
            </div>
            <h2
              id="school-contact-heading"
              className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl"
            >
              Kontak &amp; Layanan Informasi
            </h2>
          </div>
          {waHref && (
            <Button
              asChild
              size="lg"
              className="h-11 w-fit rounded-full bg-emerald-600 px-5 text-white hover:bg-emerald-700"
            >
              <a href={waHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4" aria-hidden="true" />
                Chat WhatsApp Sekolah
              </a>
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {website.address && (
            <div className="flex flex-col gap-2 rounded-2xl border bg-background p-5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <MapPin className="size-5" aria-hidden="true" />
              </div>
              <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Alamat
              </div>
              <p className="text-sm leading-relaxed text-foreground">{website.address}</p>
            </div>
          )}
          {(website.phone || website.whatsapp) && (
            <div className="flex flex-col gap-2 rounded-2xl border bg-background p-5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Phone className="size-5" aria-hidden="true" />
              </div>
              <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Telepon / WhatsApp
              </div>
              <a
                href={`tel:${(website.phone || website.whatsapp || '').replace(/[^\d+]/g, '')}`}
                className="text-sm font-semibold text-foreground hover:text-primary hover:underline"
              >
                {website.phone || website.whatsapp}
              </a>
            </div>
          )}
          {website.email && (
            <div className="flex flex-col gap-2 rounded-2xl border bg-background p-5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Mail className="size-5" aria-hidden="true" />
              </div>
              <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Email Resmi
              </div>
              <a
                href={`mailto:${website.email}`}
                className="break-all text-sm font-semibold text-foreground hover:text-primary hover:underline"
              >
                {website.email}
              </a>
            </div>
          )}
          {website.operationalHours && (
            <div className="flex flex-col gap-2 rounded-2xl border bg-background p-5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Clock className="size-5" aria-hidden="true" />
              </div>
              <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Jam Layanan
              </div>
              <p className="text-sm font-medium text-foreground">{website.operationalHours}</p>
            </div>
          )}
        </div>

        {socials.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="mr-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Media Sosial Resmi:
            </span>
            {socials.map((s) => (
              <a
                key={s.key}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {s.key}
                <ExternalLink className="size-3.5 opacity-60" aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>

      {waHref && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Hubungi ${schoolName} via WhatsApp`}
          className="fixed right-4 bottom-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-emerald-600 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-950/25 transition-transform hover:scale-105 hover:bg-emerald-700 sm:right-6 sm:bottom-6"
        >
          <MessageCircle className="size-5" aria-hidden="true" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}
    </section>
  );
}
