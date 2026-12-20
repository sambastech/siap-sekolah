import type { WebsiteLayoutPreset } from '../types';

export function ThemeMiniPreview({
  layout,
  primaryColor,
  accentColor,
  className = 'h-40',
}: {
  layout: WebsiteLayoutPreset;
  primaryColor: string;
  accentColor: string;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden border-b border-slate-200/80 bg-slate-100 select-none ${className}`}
      aria-hidden="true"
    >
      {/* Top mini navbar */}
      <div
        className="flex h-5 items-center justify-between px-3"
        style={{
          backgroundColor:
            layout === 'minimal' ||
            layout === 'portal' ||
            layout === 'modern-split' ||
            layout === 'bento'
              ? '#ffffff'
              : primaryColor,
          borderBottom:
            layout === 'minimal' || layout === 'portal' || layout === 'bento'
              ? '1px solid #e2e8f0'
              : undefined,
        }}
      >
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ backgroundColor: accentColor }} />
          <span
            className="h-1.5 w-12 rounded-full opacity-80"
            style={{
              backgroundColor:
                layout === 'minimal' ||
                layout === 'portal' ||
                layout === 'modern-split' ||
                layout === 'bento'
                  ? '#0f172a'
                  : '#ffffff',
            }}
          />
        </div>
        <div className="flex gap-1.5">
          <span className="h-1 w-5 rounded-full bg-current opacity-30" />
          <span className="h-1 w-5 rounded-full bg-current opacity-30" />
          <span className="h-1.5 w-6 rounded-xs" style={{ backgroundColor: accentColor }} />
        </div>
      </div>

      {/* Layout-specific hero wireframe */}
      {layout === 'modern-split' || layout === 'bento' || layout === 'nusantara' ? (
        <div
          className="grid h-[calc(100%-1.25rem)] grid-cols-12 items-center gap-3 px-4 py-3"
          style={{ backgroundColor: layout === 'nusantara' ? '#f4efe6' : '#f8fafc' }}
        >
          <div className="col-span-6 space-y-2">
            <span
              className="block h-1.5 w-10 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
            <span className="block h-3 w-4/5 rounded bg-slate-800" />
            <span className="block h-1.5 w-3/4 rounded bg-slate-400" />
            <span
              className="block h-4 w-14 rounded-full"
              style={{ backgroundColor: primaryColor }}
            />
          </div>
          <div
            className="col-span-6 h-24 rounded-xl border border-slate-200 shadow-xs"
            style={{ background: `linear-gradient(135deg, ${primaryColor}33, ${accentColor}44)` }}
          />
        </div>
      ) : layout === 'portal' ? (
        <div className="flex h-[calc(100%-1.25rem)] flex-col gap-2 bg-white px-4 py-2.5">
          <div className="flex items-end justify-between border-b-2 border-slate-900 pb-1.5">
            <span className="h-3 w-32 rounded-xs bg-slate-900" />
            <span className="h-3.5 w-12 rounded-xs" style={{ backgroundColor: primaryColor }} />
          </div>
          <div
            className="h-12 w-full rounded-xs"
            style={{ background: `linear-gradient(90deg, ${primaryColor}, ${accentColor})` }}
          />
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2 h-8 rounded-xs bg-slate-200" />
            <div className="space-y-1">
              <div className="h-2 w-full bg-slate-300" />
              <div className="h-2 w-4/5 bg-slate-200" />
            </div>
          </div>
        </div>
      ) : layout === 'minimal' ? (
        <div className="flex h-[calc(100%-1.25rem)] flex-col justify-between bg-white px-5 py-3">
          <div className="space-y-1.5">
            <span className="block h-1 w-10 bg-slate-400" />
            <span className="block h-3.5 w-3/4 bg-slate-900" />
            <span className="block h-1.5 w-1/2 bg-slate-300" />
          </div>
          <div
            className="h-12 w-full rounded-xs opacity-85"
            style={{ background: `linear-gradient(90deg, ${primaryColor}, ${accentColor})` }}
          />
        </div>
      ) : layout === 'nature' ? (
        <div
          className="relative flex h-[calc(100%-1.25rem)] items-end p-3"
          style={{ background: `linear-gradient(135deg, ${primaryColor}, ${accentColor}cc)` }}
        >
          <div className="w-3/5 space-y-1.5 rounded-lg bg-[#f6f4ec] p-2.5 shadow-md">
            <span
              className="block h-1.5 w-10 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
            <span className="block h-2.5 w-4/5 rounded bg-emerald-950" />
            <span
              className="block h-3 w-12 rounded-full"
              style={{ backgroundColor: primaryColor }}
            />
          </div>
        </div>
      ) : layout === 'playful' ? (
        <div className="flex h-[calc(100%-1.25rem)] flex-col bg-[#fffcf7]">
          <div
            className="h-16 w-full"
            style={{ background: `linear-gradient(90deg, ${primaryColor}, ${accentColor})` }}
          />
          <div className="mx-auto -mt-7 flex w-4/5 flex-col items-center gap-1.5 rounded-xl border border-amber-200 bg-white p-2.5 shadow-sm">
            <span className="h-1.5 w-10 rounded-full" style={{ backgroundColor: accentColor }} />
            <span className="h-2.5 w-3/4 rounded bg-slate-800" />
            <span className="h-3 w-12 rounded-md" style={{ backgroundColor: primaryColor }} />
          </div>
        </div>
      ) : layout === 'vocational' ? (
        <div
          className="grid h-[calc(100%-1.25rem)] grid-cols-12 items-center gap-2 px-3 py-2"
          style={{ background: `linear-gradient(135deg, #09090b, ${primaryColor})` }}
        >
          <div className="col-span-7 space-y-1.5">
            <span className="block h-1.5 w-12" style={{ backgroundColor: accentColor }} />
            <span className="block h-3 w-5/6 bg-white" />
            <span className="block h-3 w-12" style={{ backgroundColor: accentColor }} />
          </div>
          <div className="col-span-5 space-y-1.5 border border-white/20 bg-black/50 p-2">
            <div className="grid grid-cols-2 gap-1">
              <span className="h-4 bg-white/15" />
              <span className="h-4 bg-white/15" />
            </div>
            <div className="flex gap-1">
              <span className="h-2 w-5" style={{ backgroundColor: accentColor }} />
              <span className="h-2 w-5" style={{ backgroundColor: accentColor }} />
            </div>
          </div>
        </div>
      ) : layout === 'madrasah' || layout === 'prestige' ? (
        <div
          className="relative flex h-[calc(100%-1.25rem)] flex-col items-center justify-center gap-1.5 px-4 text-center"
          style={{ background: `linear-gradient(180deg, ${primaryColor}, #0f172a)` }}
        >
          <div
            className="pointer-events-none absolute inset-2 rounded-md border opacity-45"
            style={{ borderColor: accentColor }}
          />
          <span className="h-1.5 w-14 rounded-full" style={{ backgroundColor: accentColor }} />
          <span className="h-3 w-40 rounded-xs bg-white" />
          <span className="h-1.5 w-28 rounded-xs bg-white/60" />
          <span className="mt-1 h-3.5 w-14 rounded-full" style={{ backgroundColor: accentColor }} />
        </div>
      ) : (
        /* classic & gradient: bottom-left full-bleed editorial + quick strip */
        <div className="flex h-[calc(100%-1.25rem)] flex-col">
          <div
            className="flex flex-1 flex-col justify-end gap-1.5 px-4 pb-3"
            style={{ background: `linear-gradient(135deg, ${primaryColor}, #0f172a)` }}
          >
            <span className="h-1.5 w-12" style={{ backgroundColor: accentColor }} />
            <span className="h-3 w-3/4 rounded-xs bg-white" />
            <span className="h-1.5 w-1/2 rounded-xs bg-white/65" />
          </div>
          {layout === 'gradient' && (
            <div className="grid h-6 grid-cols-3 divide-x divide-white/15 bg-slate-900">
              <div style={{ backgroundColor: accentColor }} />
              <div className="bg-slate-900" />
              <div className="bg-slate-900" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
