import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { api } from '@/lib/api';
import { LoginScreen } from '../components/login-screen';

export function Component() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const impersonateToken = searchParams.get('impersonate');
  const [impError, setImpError] = useState<string | null>(null);

  useEffect(() => {
    if (!impersonateToken) return;
    let cancelled = false;
    void api
      .post('/auth/impersonate/accept', { token: impersonateToken })
      .then(async () => {
        if (cancelled) return;
        await qc.invalidateQueries({ queryKey: ['me'] });
        void navigate('/app', { replace: true });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setImpError(
          err instanceof Error ? err.message : 'Tautan impersonation tidak valid atau kedaluwarsa.',
        );
      });
    return () => {
      cancelled = true;
    };
  }, [impersonateToken, navigate, qc]);

  if (impersonateToken && !impError) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-[#172554] p-6 text-white">
        <Loader2 className="size-8 animate-spin text-amber-400" aria-hidden="true" />
        <p className="text-sm font-medium">Memverifikasi sesi impersonation Super Admin...</p>
      </main>
    );
  }

  return (
    <>
      {impError && (
        <div className="fixed inset-x-0 top-4 z-50 mx-auto max-w-md px-4">
          <Alert variant="destructive">
            <AlertCircle className="size-4" aria-hidden="true" />
            <AlertDescription>{impError}</AlertDescription>
          </Alert>
        </div>
      )}
      <LoginScreen variant="school" />
    </>
  );
}
