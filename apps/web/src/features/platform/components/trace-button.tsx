import type { ReactNode } from 'react';

export function TraceButton({
  title,
  onClick,
  className,
  children,
}: {
  title: string;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      className={`max-w-full truncate text-left underline-offset-2 hover:text-primary hover:underline ${className ?? ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {children}
    </button>
  );
}
