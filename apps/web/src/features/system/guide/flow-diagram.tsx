import { ArrowDown, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import type { FlowStep } from './guide-types';

export function FlowDiagram({
  title,
  steps,
  publicMode = false,
}: {
  title: string;
  steps: FlowStep[];
  publicMode?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </div>
      <div className="flex flex-col items-stretch gap-2 xl:flex-row xl:items-center">
        {steps.map((item, idx) => (
          <div key={item.step} className="contents">
            <FlowNode item={item} publicMode={publicMode} />
            {idx < steps.length - 1 && (
              <div className="flex items-center justify-center text-muted-foreground">
                <ArrowRight className="hidden size-4 xl:block" aria-hidden="true" />
                <ArrowDown className="size-4 xl:hidden" aria-hidden="true" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function FlowNode({ item, publicMode = false }: { item: FlowStep; publicMode?: boolean }) {
  const inner = (
    <>
      <div className="flex items-center justify-between gap-2">
        <Badge variant="secondary" className="text-2xs font-semibold tabular-nums">
          Langkah {item.step}
        </Badge>
        {!publicMode && (
          <ArrowRight
            className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
            aria-hidden="true"
          />
        )}
      </div>
      <div className="text-sm font-semibold leading-snug">{item.title}</div>
      <p className="text-xs leading-relaxed text-muted-foreground">{item.subtitle}</p>
    </>
  );

  if (publicMode) {
    return (
      <div
        className={`flex flex-1 flex-col justify-between gap-1.5 rounded-lg border p-3 ${item.tone}`}
      >
        {inner}
      </div>
    );
  }

  return (
    <Link
      to={item.path}
      className={`group flex flex-1 flex-col justify-between gap-1.5 rounded-lg border p-3 transition-all hover:-translate-y-0.5 hover:shadow-sm ${item.tone}`}
    >
      {inner}
    </Link>
  );
}
