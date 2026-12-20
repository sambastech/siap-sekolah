import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';

import { useConfirm } from '@/hooks/use-confirm';

export function useUnsavedChanges(dirty: boolean) {
  const confirm = useConfirm();
  const bypass = useRef(false);
  const prompting = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !bypass.current && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== 'blocked' || prompting.current) return;
    prompting.current = true;
    void confirm({
      title: 'Perubahan belum disimpan',
      description: 'Jika keluar sekarang, perubahan yang belum disimpan akan hilang.',
      confirmLabel: 'Keluar tanpa menyimpan',
      cancelLabel: 'Tetap di halaman',
      destructive: true,
    }).then((leave) => {
      prompting.current = false;
      if (leave) blocker.proceed();
      else blocker.reset();
    });
  }, [blocker, confirm]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  return {
    allowNavigation: () => {
      bypass.current = true;
    },
  };
}
