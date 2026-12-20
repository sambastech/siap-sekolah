import { Badge } from '@/components/ui/badge';
import { formatDate, formatDateTime } from '@/lib/format';
import { cn } from 'cn';

import { DISPOSITION_LABEL } from '../labels';
import type { Disposition } from '../types';

function Node({ d, all, depth }: { d: Disposition; all: Disposition[]; depth: number }) {
  const children = all.filter((x) => x.parentId === d.id);
  return (
    <li className={cn('flex flex-col gap-2', depth > 0 && 'border-l pl-4')}>
      <div className="rounded-lg border p-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{d.from.name}</span>
          <span className="text-muted-foreground">→</span>
          <span className="font-medium">{d.to.name}</span>
          <Badge
            variant={
              d.status === 'DONE' ? 'default' : d.status === 'READ' ? 'secondary' : 'outline'
            }
          >
            {DISPOSITION_LABEL[d.status]}
          </Badge>
          <span className="text-xs text-muted-foreground">{formatDateTime(d.createdAt)}</span>
        </div>
        <p className="mt-1 whitespace-pre-line">{d.instruction}</p>
        {d.dueOn && (
          <p className="text-xs text-muted-foreground">Batas waktu {formatDate(d.dueOn)}</p>
        )}
        {d.response && (
          <p className="mt-2 rounded-md bg-muted/50 p-2 whitespace-pre-line">
            <span className="font-medium">Tindak lanjut:</span> {d.response}
          </p>
        )}
      </div>
      {children.length > 0 && (
        <ul className="flex flex-col gap-2">
          {children.map((c) => (
            <Node key={c.id} d={c} all={all} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function DispositionTimeline({ items }: { items: Disposition[] }) {
  if (!items.length) {
    return <p className="py-4 text-center text-sm text-muted-foreground">Belum ada disposisi.</p>;
  }
  const ids = new Set(items.map((d) => d.id));
  const roots = items.filter((d) => !d.parentId || !ids.has(d.parentId));
  return (
    <ul className="flex flex-col gap-3">
      {roots.map((d) => (
        <Node key={d.id} d={d} all={items} depth={0} />
      ))}
    </ul>
  );
}
