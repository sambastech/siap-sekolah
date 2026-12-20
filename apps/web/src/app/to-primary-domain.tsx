import { useEffect } from 'react';

import { PRIMARY_ORIGIN } from '@/lib/site-host';

export function Component() {
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    window.location.replace(`${PRIMARY_ORIGIN}${pathname}${search}${hash}`);
  }, []);
  return null;
}
