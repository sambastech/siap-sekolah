import { type WebsiteLayoutPreset } from '../types';

export function LayoutWireframe({ id }: { id: WebsiteLayoutPreset }) {
  switch (id) {
    case 'classic':
      return (
        <>
          <div className="flex flex-1 flex-col justify-end rounded bg-slate-800 p-1.5">
            <div className="h-1.5 w-12 rounded bg-white/80" />
            <div className="mt-1 h-1 w-16 rounded bg-white/40" />
          </div>
          <div className="grid grid-cols-4 gap-1">
            <div className="h-2 rounded bg-muted" />
            <div className="h-2 rounded bg-muted" />
            <div className="h-2 rounded bg-muted" />
            <div className="h-2 rounded bg-muted" />
          </div>
        </>
      );
    case 'modern-split':
      return (
        <>
          <div className="grid flex-1 grid-cols-2 gap-1.5">
            <div className="flex flex-col justify-center gap-1">
              <div className="h-1.5 w-full rounded bg-foreground/70" />
              <div className="h-1 w-4/5 rounded bg-muted-foreground/40" />
              <div className="mt-0.5 h-2 w-8 rounded-full bg-primary/70" />
            </div>
            <div className="rotate-2 rounded-lg bg-primary/20" />
          </div>
          <div className="grid grid-cols-4 gap-1">
            <div className="h-2 rounded-full bg-muted" />
            <div className="h-2 rounded-full bg-muted" />
            <div className="h-2 rounded-full bg-muted" />
            <div className="h-2 rounded-full bg-muted" />
          </div>
        </>
      );
    case 'portal':
      return (
        <>
          <div className="flex items-center justify-between rounded bg-slate-800 px-1.5 py-1">
            <div className="h-1.5 w-14 rounded bg-white/70" />
            <div className="h-2 w-7 rounded bg-amber-400" />
          </div>
          <div className="grid flex-1 grid-cols-3 gap-1">
            <div className="col-span-2 rounded bg-muted" />
            <div className="flex flex-col gap-1">
              <div className="flex-1 rounded bg-muted" />
              <div className="flex-1 rounded bg-muted" />
            </div>
          </div>
        </>
      );
    case 'vocational':
      return (
        <>
          <div className="grid flex-1 grid-cols-5 gap-1.5 bg-slate-900 p-1.5">
            <div className="col-span-3 flex flex-col justify-center gap-1">
              <div className="h-2 w-full bg-white/85" />
              <div className="h-1 w-3/4 bg-white/40" />
              <div className="mt-0.5 h-2 w-8 bg-amber-400" />
            </div>
            <div className="col-span-2 bg-white/20 [clip-path:polygon(0_0,100%_0,100%_80%,80%_100%,0_100%)]" />
          </div>
          <div className="flex gap-1 bg-amber-400 px-1 py-0.5">
            <div className="h-1 w-3 bg-slate-900/70" />
            <div className="h-1 w-3 bg-slate-900/70" />
            <div className="h-1 w-3 bg-slate-900/70" />
          </div>
        </>
      );
    case 'madrasah':
      return (
        <div className="flex flex-1 items-center justify-between gap-2 rounded bg-emerald-900 p-1.5">
          <div className="flex flex-1 flex-col gap-1">
            <div className="h-1 w-8 rounded bg-amber-300/90" />
            <div className="h-1.5 w-full rounded bg-white/85" />
            <div className="h-1 w-3/4 rounded bg-white/40" />
            <div className="mt-0.5 h-2 w-8 rounded-full bg-amber-300" />
          </div>
          <div className="h-full w-9 rounded-t-full rounded-b border border-amber-300/80 bg-white/15" />
        </div>
      );
    case 'minimal':
      return (
        <div className="flex flex-1 flex-col justify-center gap-1.5 bg-white px-1">
          <div className="h-2.5 w-3/4 rounded-sm bg-slate-800" />
          <div className="h-1 w-1/2 rounded-sm bg-slate-300" />
          <div className="mt-1 h-px w-full bg-slate-200" />
          <div className="grid grid-cols-4 gap-2">
            <div className="h-1.5 rounded-sm bg-slate-300" />
            <div className="h-1.5 rounded-sm bg-slate-300" />
            <div className="h-1.5 rounded-sm bg-slate-300" />
            <div className="h-1.5 rounded-sm bg-slate-300" />
          </div>
        </div>
      );
    case 'playful':
      return (
        <>
          <div className="grid h-1 grid-cols-5">
            <span className="bg-sky-400" />
            <span className="bg-amber-400" />
            <span className="bg-rose-400" />
            <span className="bg-emerald-400" />
            <span className="bg-violet-400" />
          </div>
          <div className="flex flex-1 items-center gap-2 rounded-lg bg-amber-50 p-1.5">
            <div className="flex flex-1 flex-col gap-1">
              <div className="h-2 w-full rounded-full bg-slate-700" />
              <div className="h-2 w-10 rounded-full bg-primary" />
            </div>
            <div className="size-9 rounded-xl border-2 border-white bg-sky-300 shadow" />
          </div>
          <div className="grid grid-cols-4 gap-1">
            <div className="h-2 rounded-full bg-sky-200" />
            <div className="h-2 rounded-full bg-amber-200" />
            <div className="h-2 rounded-full bg-rose-200" />
            <div className="h-2 rounded-full bg-emerald-200" />
          </div>
        </>
      );
    case 'prestige':
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded bg-slate-950 p-1.5 ring-1 ring-amber-300/40 ring-inset">
          <div className="h-1 w-10 rounded bg-amber-300/80" />
          <div className="h-1.5 w-20 rounded bg-white/85" />
          <div className="flex items-center gap-1">
            <span className="h-px w-3 bg-amber-300" />
            <span className="size-1 rotate-45 bg-amber-300" />
            <span className="h-px w-3 bg-amber-300" />
          </div>
          <div className="mt-0.5 h-2 w-10 border border-amber-300" />
        </div>
      );
    case 'nature':
      return (
        <div className="flex flex-1 items-center gap-2 rounded bg-[#f6f4ec] p-1.5">
          <div className="flex flex-1 flex-col gap-1">
            <div className="h-1 w-8 rounded-full bg-emerald-600/40" />
            <div className="h-1.5 w-full rounded bg-emerald-950" />
            <div className="h-2 w-9 rounded-full bg-emerald-800" />
          </div>
          <div className="size-11 rounded-[60%_40%_55%_45%/50%_60%_40%_50%] bg-emerald-400" />
        </div>
      );
    case 'gradient':
      return (
        <>
          <div className="flex flex-1 flex-col justify-center gap-1 rounded bg-linear-to-br from-primary to-sidebar-primary p-1.5">
            <div className="h-1.5 w-3/4 rounded bg-white/90" />
            <div className="h-1 w-1/2 rounded bg-white/50" />
          </div>
          <div className="mx-2 -mt-3 grid grid-cols-3 gap-1 rounded-md bg-white p-1 shadow">
            <div className="h-1.5 rounded bg-primary/60" />
            <div className="h-1.5 rounded bg-primary/60" />
            <div className="h-1.5 rounded bg-primary/60" />
          </div>
        </>
      );
    case 'nusantara':
      return (
        <>
          <div className="h-0.5 w-full bg-amber-500" />
          <div className="grid flex-1 grid-cols-2 items-center gap-1.5 rounded bg-[#f4efe6] p-1.5">
            <div className="flex flex-col gap-1">
              <div className="h-1 w-8 rounded bg-amber-600/70" />
              <div className="h-1.5 w-full rounded bg-stone-900" />
              <div className="h-2 w-9 rounded bg-primary" />
            </div>
            <div className="h-10 rounded border border-amber-400/70 bg-stone-300 shadow-xs" />
          </div>
        </>
      );
    case 'bento':
      return (
        <div className="grid flex-1 grid-cols-5 gap-1.5 rounded bg-slate-50 p-1.5">
          <div className="col-span-2 flex flex-col justify-between gap-1">
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded bg-slate-900" />
              <div className="h-1 w-3/4 rounded bg-slate-400" />
            </div>
            <div className="grid grid-cols-2 gap-1">
              <div className="h-3 rounded bg-white ring-1 ring-slate-200" />
              <div className="h-3 rounded bg-primary/20" />
            </div>
          </div>
          <div className="col-span-3 flex flex-col gap-1">
            <div className="flex-1 rounded-md bg-primary/25 ring-1 ring-primary/30" />
            <div className="grid grid-cols-3 gap-0.5">
              <div className="h-1.5 rounded-xs bg-slate-300" />
              <div className="h-1.5 rounded-xs bg-slate-200" />
              <div className="h-1.5 rounded-xs bg-slate-200" />
            </div>
          </div>
        </div>
      );
  }
}
