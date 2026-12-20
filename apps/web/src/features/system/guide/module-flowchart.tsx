import { GitFork } from 'lucide-react';

export type SimpleChartNode = {
  kind: 'start' | 'end' | 'io' | 'process';
  label: string;
  sub?: string;
};

export type DecisionBranch = {
  tag: string;
  tone?: 'emerald' | 'amber' | 'rose' | 'blue';
  steps: SimpleChartNode[];
};

export type ChartStep =
  | SimpleChartNode
  | {
      kind: 'decision';
      label: string;
      branches: DecisionBranch[];
    };

export type ModuleFlowchartDef = {
  title: string;
  steps: ChartStep[];
};

const BRANCH_TONE: Record<NonNullable<DecisionBranch['tone']>, string> = {
  emerald:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800',
  amber:
    'bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
  rose: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800',
  blue: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800',
};

function DownArrow() {
  return (
    <div className="flex justify-center py-0.5" aria-hidden="true">
      <svg
        width="16"
        height="22"
        viewBox="0 0 16 22"
        className="text-slate-400 dark:text-slate-500"
      >
        <line x1="8" y1="0" x2="8" y2="16" stroke="currentColor" strokeWidth="1.75" />
        <polygon points="3,14 13,14 8,21" fill="currentColor" />
      </svg>
    </div>
  );
}

function FlowchartNode({ node }: { node: SimpleChartNode }) {
  if (node.kind === 'start' || node.kind === 'end') {
    const isStart = node.kind === 'start';
    return (
      <div
        className={`mx-auto inline-flex min-w-44 max-w-xs flex-col items-center rounded-full border-2 px-5 py-2 text-center shadow-2xs ${
          isStart
            ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500/80 dark:bg-emerald-950/60 dark:text-emerald-100'
            : 'border-blue-600 bg-blue-50 text-blue-950 dark:border-blue-500/80 dark:bg-blue-950/60 dark:text-blue-100'
        }`}
      >
        <span className="text-xs font-bold leading-snug">{node.label}</span>
        {node.sub && <span className="mt-0.5 text-2xs opacity-80">{node.sub}</span>}
      </div>
    );
  }

  if (node.kind === 'io') {
    return (
      <div className="relative mx-auto w-full max-w-sm">
        <div
          className="relative flex flex-col items-center justify-center px-7 py-2.5 text-center"
          style={{ minHeight: '44px' }}
        >
          <svg
            viewBox="0 0 320 64"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 size-full text-cyan-50 dark:text-cyan-950/50"
            aria-hidden="true"
          >
            <polygon
              points="20,2 316,2 300,62 4,62"
              fill="currentColor"
              stroke="rgb(6 182 212)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <span className="relative z-10 text-xs font-semibold leading-snug text-cyan-950 dark:text-cyan-100">
            {node.label}
          </span>
          {node.sub && (
            <span className="relative z-10 mt-0.5 text-2xs text-cyan-800/85 dark:text-cyan-200/80">
              {node.sub}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center rounded-md border-2 border-indigo-400/80 bg-indigo-50/70 px-4 py-2.5 text-center shadow-2xs dark:border-indigo-500/70 dark:bg-indigo-950/40">
      <span className="text-xs font-semibold leading-snug text-slate-900 dark:text-slate-100">
        {node.label}
      </span>
      {node.sub && <span className="mt-0.5 text-2xs text-muted-foreground">{node.sub}</span>}
    </div>
  );
}

function DecisionNode({ label, branches }: { label: string; branches: DecisionBranch[] }) {
  const cols = branches.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2';
  return (
    <div className="flex w-full flex-col items-center">
      <div className="relative mx-auto flex h-24 w-64 items-center justify-center px-10 text-center">
        <svg
          viewBox="0 0 260 96"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full text-amber-50 dark:text-amber-950/50"
          aria-hidden="true"
        >
          <polygon
            points="130,3 257,48 130,93 3,48"
            fill="currentColor"
            stroke="rgb(245 158 11)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className="relative z-10 text-xs font-bold leading-tight text-amber-950 dark:text-amber-100">
          {label}
        </span>
      </div>

      <div className="my-1.5 h-3 w-0.5 bg-slate-300 dark:bg-slate-600" aria-hidden="true" />

      <div className={`grid w-full grid-cols-1 gap-3 ${cols}`}>
        {branches.map((branch) => (
          <div
            key={branch.tag}
            className="flex flex-col items-center rounded-xl border border-dashed border-slate-300/90 bg-background/70 p-3 dark:border-slate-700"
          >
            <span
              className={`mb-2 inline-flex rounded-full border px-2.5 py-0.5 text-2xs font-semibold ${
                BRANCH_TONE[branch.tone ?? 'blue']
              }`}
            >
              {branch.tag}
            </span>
            <div className="flex w-full flex-col items-center">
              {branch.steps.map((s, idx) => (
                <div key={`${branch.tag}-${s.label}`} className="flex w-full flex-col items-center">
                  {idx > 0 && <DownArrow />}
                  <FlowchartNode node={s} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FlowchartLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-2xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-6 rounded-full border-2 border-emerald-500 bg-emerald-50" />
        Mulai / Selesai
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="24" height="12" viewBox="0 0 24 12" aria-hidden="true">
          <polygon
            points="4,1 23,1 20,11 1,11"
            fill="rgb(236 254 255)"
            stroke="rgb(6 182 212)"
            strokeWidth="1.5"
          />
        </svg>
        Input / Output
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-5 rounded-[2px] border-2 border-indigo-400 bg-indigo-50" />
        Proses
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true">
          <polygon
            points="10,1 19,7 10,13 1,7"
            fill="rgb(255 251 235)"
            stroke="rgb(245 158 11)"
            strokeWidth="1.5"
          />
        </svg>
        Keputusan / Cabang
      </span>
    </div>
  );
}

export function ModuleFlowchart({ chart }: { chart: ModuleFlowchartDef }) {
  return (
    <div className="rounded-xl border bg-muted/20 p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          <GitFork className="size-3.5 text-primary" aria-hidden="true" />
          <span>Flowchart · {chart.title}</span>
        </div>
        <FlowchartLegend />
      </div>

      <div className="flex flex-col items-center">
        {chart.steps.map((step, idx) => (
          <div key={`${chart.title}-${idx}`} className="flex w-full flex-col items-center">
            {idx > 0 && <DownArrow />}
            {step.kind === 'decision' ? (
              <DecisionNode label={step.label} branches={step.branches} />
            ) : (
              <FlowchartNode node={step} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
