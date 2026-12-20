import { cn } from 'cn';

export function ProgressBar({
  value,
  className,
  tone = 'primary',
}: {
  value: number | null;
  className?: string;
  tone?: 'primary' | 'success';
}) {
  return (
    <div
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value ?? 0}
    >
      <div
        className={cn(
          'h-full rounded-full transition-all',
          tone === 'success' ? 'bg-emerald-500' : 'bg-primary',
        )}
        style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%` }}
      />
    </div>
  );
}

export function InitialsAvatar({ text, className }: { text: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary',
        className,
      )}
    >
      {text}
    </span>
  );
}
