import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { useUpdateWebsiteSettings } from '../hooks';
import { getInstitutionTerms, RECOMMENDED_LAYOUT } from '../site-terms';
import {
  type FontPairPreset,
  type InstalledCommunityTheme,
  type InstitutionType,
  type MajorMediaItem,
  type WebsiteConfig,
  type WebsiteExtracurricularItem,
  type WebsiteGalleryItem,
  type WebsiteHeroSlide,
  type WebsiteHighlightItem,
  type WebsiteProgramItem,
  type WebsiteLayoutPreset,
} from '../types';
import { type SettingsFormValues, settingsSchema } from '../website-settings-schema';

export function useWebsiteSettingsForm({
  initialConfig,
  majors,
}: {
  initialConfig: WebsiteConfig;
  majors: { code: string; name: string }[];
}) {
  const updateMut = useUpdateWebsiteSettings();
  const [tab, setTab] = useState('theme');
  const [layoutPreset, setLayoutPreset] = useState<WebsiteLayoutPreset>(
    initialConfig.layoutPreset ?? 'classic',
  );
  const [fontPair, setFontPair] = useState<FontPairPreset>(initialConfig.fontPair ?? 'modern');
  const [heroSlides, setHeroSlides] = useState<WebsiteHeroSlide[]>(
    () => initialConfig.heroSlides ?? [],
  );
  const [gallery, setGallery] = useState<WebsiteGalleryItem[]>(() => initialConfig.gallery ?? []);
  const [extracurriculars, setExtracurriculars] = useState<WebsiteExtracurricularItem[]>(
    () => initialConfig.extracurriculars ?? [],
  );
  const [activeCommunityThemeId, setActiveCommunityThemeId] = useState<string | null>(
    initialConfig.activeCommunityThemeId ?? null,
  );
  const [installedThemes, setInstalledThemes] = useState<InstalledCommunityTheme[]>(
    () => initialConfig.installedThemes ?? [],
  );
  const [customHtml, setCustomHtml] = useState(initialConfig.customHtml ?? '');
  const [customCss, setCustomCss] = useState(initialConfig.customCss ?? '');
  const [customHeaderHtml, setCustomHeaderHtml] = useState(initialConfig.customHeaderHtml ?? '');
  const [customFooterHtml, setCustomFooterHtml] = useState(initialConfig.customFooterHtml ?? '');

  const selectBuiltinLayout = (preset: WebsiteLayoutPreset) => {
    setLayoutPreset(preset);
    setActiveCommunityThemeId(null);
    setCustomHtml('');
    setCustomCss('');
    setCustomHeaderHtml('');
    setCustomFooterHtml('');
  };

  const selectInstalledTheme = (theme: InstalledCommunityTheme) => {
    setLayoutPreset(theme.baseLayout);
    setActiveCommunityThemeId(theme.id);
    setCustomHtml(theme.customHtml ?? '');
    setCustomCss(theme.customCss ?? '');
    setCustomHeaderHtml(theme.customHeaderHtml ?? '');
    setCustomFooterHtml(theme.customFooterHtml ?? '');
  };
  const institutionType: InstitutionType = initialConfig.institutionType ?? 'smk';
  const terms = getInstitutionTerms(institutionType);
  const recommendedLayout = RECOMMENDED_LAYOUT[institutionType];
  const [highlights, setHighlights] = useState<WebsiteHighlightItem[]>(
    () => initialConfig.highlights ?? [],
  );
  const [programs, setPrograms] = useState<WebsiteProgramItem[]>(
    () => initialConfig.programs ?? [],
  );
  const [programsTitle, setProgramsTitle] = useState(initialConfig.programsTitle ?? '');
  const programLabel =
    programsTitle.trim() ||
    (majors.length > 0
      ? terms.program
      : terms.level === 'paud'
        ? 'Program Kegiatan'
        : 'Program Unggulan');
  const [majorDrafts, setMajorDrafts] = useState<
    Record<string, { imageUrl: string; summary: string }>
  >(() => {
    const init: Record<string, { imageUrl: string; summary: string }> = {};
    for (const m of majors) {
      const cur = initialConfig.majorMedia?.[m.code];
      init[m.code] = {
        imageUrl: cur?.imageUrl ?? '',
        summary: cur?.summary ?? '',
      };
    }
    return init;
  });
  const [majorUrlError, setMajorUrlError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      tagline: initialConfig.tagline,
      heroTitle: initialConfig.heroTitle,
      heroSubtitle: initialConfig.heroSubtitle,
      heroImageUrl: initialConfig.heroImageUrl ?? '',
      principalName: initialConfig.principalName,
      principalTitle: initialConfig.principalTitle,
      principalPhotoUrl: initialConfig.principalPhotoUrl ?? '',
      principalMessage: initialConfig.principalMessage,
      vision: initialConfig.vision,
      missionsText: initialConfig.missions.join('\n'),
      address: initialConfig.address,
      phone: initialConfig.phone,
      whatsapp: initialConfig.whatsapp ?? '',
      email: initialConfig.email,
      operationalHours: initialConfig.operationalHours ?? '',
      accreditation: initialConfig.accreditation ?? '',
      socialInstagram: initialConfig.socialLinks?.instagram ?? '',
      socialFacebook: initialConfig.socialLinks?.facebook ?? '',
      socialYoutube: initialConfig.socialLinks?.youtube ?? '',
      socialTiktok: initialConfig.socialLinks?.tiktok ?? '',
      latitude: initialConfig.latitude?.toString() ?? '',
      longitude: initialConfig.longitude?.toString() ?? '',
    },
  });
  const latText = useWatch({ control, name: 'latitude' });
  const lngText = useWatch({ control, name: 'longitude' });
  const pickedPoint =
    latText !== '' &&
    lngText !== '' &&
    Number.isFinite(Number(latText)) &&
    Number.isFinite(Number(lngText))
      ? { latitude: Number(latText), longitude: Number(lngText) }
      : null;
  const updateMajorField = (code: string, field: 'imageUrl' | 'summary', value: string) => {
    setMajorUrlError(null);
    setMajorDrafts((prev) => ({
      ...prev,
      [code]: {
        imageUrl: prev[code]?.imageUrl ?? '',
        summary: prev[code]?.summary ?? '',
        [field]: value,
      },
    }));
  };
  const onSubmit = (values: SettingsFormValues) => {
    const isMediaOk = (u: string) =>
      /^https?:\/\//i.test(u) || /^\/api\/public\/blog\/media\//i.test(u);
    const majorMedia: Record<string, MajorMediaItem> = {};
    for (const m of majors) {
      const draft = majorDrafts[m.code];
      const url = (draft?.imageUrl ?? '').trim();
      const summary = (draft?.summary ?? '').trim();
      if (url && !isMediaOk(url)) {
        setMajorUrlError(`URL gambar jurusan ${m.code} tidak valid`);
        return;
      }
      if (url || summary) {
        majorMedia[m.code] = { imageUrl: url || null, summary };
      }
    }
    const cleanPrograms = programs
      .map((p) => ({
        title: p.title.trim(),
        description: p.description.trim(),
        imageUrl: (p.imageUrl ?? '').trim() || null,
      }))
      .filter((p) => p.title.length > 0);
    const badProgram = cleanPrograms.find((p) => p.imageUrl && !isMediaOk(p.imageUrl));
    if (badProgram) {
      setMajorUrlError(`URL gambar program "${badProgram.title}" tidak valid`);
      return;
    }
    const cleanHeroSlides = heroSlides
      .map((s) => ({
        imageUrl: s.imageUrl.trim(),
        eyebrow: (s.eyebrow ?? '').trim(),
        title: (s.title ?? '').trim(),
        caption: (s.caption ?? '').trim(),
      }))
      .filter((s) => s.imageUrl.length > 0 && isMediaOk(s.imageUrl));
    const cleanGallery = gallery
      .map((g) => ({
        imageUrl: g.imageUrl.trim(),
        title: g.title.trim(),
        caption: (g.caption ?? '').trim(),
        category: (g.category ?? 'Kegiatan').trim() || 'Kegiatan',
      }))
      .filter((g) => g.imageUrl.length > 0 && g.title.length > 0 && isMediaOk(g.imageUrl));
    const cleanExtracurriculars = extracurriculars
      .map((x) => ({
        name: x.name.trim(),
        category: (x.category ?? 'Ekstrakurikuler').trim() || 'Ekstrakurikuler',
        schedule: (x.schedule ?? '').trim(),
        description: (x.description ?? '').trim(),
      }))
      .filter((x) => x.name.length > 0);
    setMajorUrlError(null);

    const missions = values.missionsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, 15);

    updateMut.mutate(
      {
        layoutPreset,
        fontPair,
        tagline: values.tagline,
        heroTitle: values.heroTitle,
        heroSubtitle: values.heroSubtitle,
        heroImageUrl: values.heroImageUrl || null,
        heroSlides: cleanHeroSlides,
        gallery: cleanGallery,
        extracurriculars: cleanExtracurriculars,
        principalName: values.principalName,
        principalTitle: values.principalTitle,
        principalPhotoUrl: values.principalPhotoUrl || null,
        principalMessage: values.principalMessage,
        vision: values.vision,
        missions,
        address: values.address,
        latitude: values.latitude === '' ? null : Number(Number(values.latitude).toFixed(6)),
        longitude: values.longitude === '' ? null : Number(Number(values.longitude).toFixed(6)),
        phone: values.phone,
        whatsapp: values.whatsapp,
        email: values.email,
        operationalHours: values.operationalHours,
        accreditation: values.accreditation,
        socialLinks: {
          instagram: values.socialInstagram || null,
          facebook: values.socialFacebook || null,
          youtube: values.socialYoutube || null,
          tiktok: values.socialTiktok || null,
        },
        highlights: highlights
          .map((h) => ({ title: h.title.trim(), description: h.description.trim() }))
          .filter((h) => h.title.length > 0),
        majorMedia,
        programsTitle: programsTitle.trim(),
        programs: cleanPrograms,
        customHtml,
        customCss,
        customHeaderHtml,
        customFooterHtml,
        activeCommunityThemeId,
        installedThemes,
      },
      {
        onSuccess: () => toast.success('Pengaturan website sekolah berhasil disimpan'),
      },
    );
  };

  return {
    updateMut,
    tab,
    setTab,
    layoutPreset,
    setLayoutPreset,
    fontPair,
    setFontPair,
    heroSlides,
    setHeroSlides,
    gallery,
    setGallery,
    extracurriculars,
    setExtracurriculars,
    activeCommunityThemeId,
    setActiveCommunityThemeId,
    installedThemes,
    setInstalledThemes,
    customHtml,
    setCustomHtml,
    customCss,
    setCustomCss,
    customHeaderHtml,
    setCustomHeaderHtml,
    customFooterHtml,
    setCustomFooterHtml,
    selectBuiltinLayout,
    selectInstalledTheme,
    institutionType,
    terms,
    recommendedLayout,
    highlights,
    setHighlights,
    programs,
    setPrograms,
    programsTitle,
    setProgramsTitle,
    programLabel,
    majorDrafts,
    setMajorDrafts,
    majorUrlError,
    setMajorUrlError,
    register,
    handleSubmit,
    setValue,
    control,
    errors,
    latText,
    lngText,
    pickedPoint,
    updateMajorField,
    onSubmit,
  };
}

export type WebsiteSettingsFormState = ReturnType<typeof useWebsiteSettingsForm>;
