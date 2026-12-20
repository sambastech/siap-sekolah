import { BRAND, PRIMARY_ORIGIN } from '@/lib/site-host';
import { copyright } from '../site-shell-utils';
import type { ShellContext } from '../site/shell-types';

export function SiteCopyright({ ctx }: { ctx: ShellContext }) {
  return (
    <>
      {copyright(ctx)}{' '}
      <span className="whitespace-nowrap">
        Ditenagai oleh{' '}
        <a
          href={PRIMARY_ORIGIN}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline-offset-4 hover:underline"
        >
          {BRAND.name}
        </a>
      </span>
    </>
  );
}
