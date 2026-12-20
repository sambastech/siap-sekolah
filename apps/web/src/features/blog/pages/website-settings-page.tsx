import { AlertCircle, ExternalLink, Loader2, Save } from 'lucide-react';

import { type ReactNode } from 'react';

import { Link } from 'react-router';

import { PageHeader } from '@/components/layout/page-header';

import { Alert, AlertDescription } from '@/components/ui/alert';

import { Button } from '@/components/ui/button';

import { Skeleton } from '@/components/ui/skeleton';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { useMe } from '@/features/auth/use-me';
import { SELF_HOSTED } from '@/lib/site-host';

import { useWebsiteSettings } from '../hooks';

import { useWebsiteDomain } from '../use-website-domain';

import { WebsiteDomainSection } from '../components/website-domain-card';
import { SelfHostedDomainInfo } from '../components/website-domain-help';

import { type WebsiteConfig } from '../types';
import { LAYOUT_PRESET_OPTIONS } from '../website-layout-presets';
import { useWebsiteSettingsForm } from '../components/use-website-settings-form';
import { ContactTab } from '../components/website-contact-tab';
import { GalleryTab } from '../components/website-gallery-tab';
import { HeroTab } from '../components/website-hero-tab';
import { MajorsTab } from '../components/website-majors-tab';
import { ProfileTab } from '../components/website-profile-tab';
import { ThemeTab } from '../components/website-theme-tab';

function WebsiteSettingsForm({
  initialConfig,
  majors,
  canManage,
  domainTab,
}: {
  initialConfig: WebsiteConfig;
  majors: { code: string; name: string }[];
  canManage: boolean;
  domainTab?: ReactNode;
}) {
  const settings = useWebsiteSettingsForm({ initialConfig, majors });
  const { updateMut, tab, setTab, programs, programLabel, majorUrlError, handleSubmit, onSubmit } =
    settings;

  return (
    <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-6">
      <TabsList className="w-full justify-start overflow-x-auto">
        <TabsTrigger value="theme">
          Tema ({LAYOUT_PRESET_OPTIONS.length + (initialConfig.installedThemes?.length ?? 0)})
        </TabsTrigger>
        <TabsTrigger value="hero">
          Beranda &amp; Slideshow ({settings.heroSlides.length})
        </TabsTrigger>
        <TabsTrigger value="gallery">Galeri &amp; Ekskul ({settings.gallery.length})</TabsTrigger>
        <TabsTrigger value="profile">Sambutan &amp; Visi Misi</TabsTrigger>
        <TabsTrigger value="majors">
          {programLabel} ({majors.length > 0 ? majors.length : programs.length})
        </TabsTrigger>
        <TabsTrigger value="contact">Kontak &amp; Alamat</TabsTrigger>
        {domainTab && <TabsTrigger value="domain">Domain Website</TabsTrigger>}
      </TabsList>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
        {(updateMut.error || majorUrlError) && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{majorUrlError ?? updateMut.error?.message}</AlertDescription>
          </Alert>
        )}

        <ThemeTab settings={settings} canManage={canManage} />

        <HeroTab settings={settings} canManage={canManage} />

        <GalleryTab settings={settings} canManage={canManage} />

        <ProfileTab settings={settings} canManage={canManage} />

        <MajorsTab settings={settings} canManage={canManage} majors={majors} />

        <ContactTab settings={settings} canManage={canManage} />

        {canManage && tab !== 'domain' && (
          <div className="flex justify-end">
            <Button type="submit" disabled={updateMut.isPending}>
              {updateMut.isPending ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              Simpan pengaturan website
            </Button>
          </div>
        )}
      </form>
      {domainTab && (
        <TabsContent value="domain" className="mt-0">
          {domainTab}
        </TabsContent>
      )}
    </Tabs>
  );
}

export function Component() {
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('blog.category.manage');
  const { data, isLoading, error } = useWebsiteSettings();
  const { data: domain } = useWebsiteDomain(canManage);
  const activeDomain = domain?.status === 'ACTIVE' ? domain.customDomain : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pengaturan website sekolah"
        description="Atur konten halaman utama publik: hero, sambutan kepala sekolah, visi misi, foto jurusan, dan kontak."
        actions={
          activeDomain ? (
            <Button asChild variant="outline">
              <a href={`https://${activeDomain}/`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" aria-hidden="true" />
                Lihat website publik
              </a>
            </Button>
          ) : data?.schoolSlug ? (
            <Button asChild variant="outline">
              <Link to={`/site/${data.schoolSlug}`} target="_blank" rel="noreferrer">
                <ExternalLink className="size-4" aria-hidden="true" />
                Lihat website publik
              </Link>
            </Button>
          ) : undefined
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {isLoading || !data ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <WebsiteSettingsForm
          key={`${JSON.stringify(data.config)}-${data.majors.length}`}
          initialConfig={data.config}
          majors={data.majors}
          canManage={canManage}
          domainTab={
            !canManage ? undefined : SELF_HOSTED ? (
              <SelfHostedDomainInfo />
            ) : (
              <WebsiteDomainSection schoolName={me?.school.name ?? 'sekolah'} />
            )
          }
        />
      )}
    </div>
  );
}
