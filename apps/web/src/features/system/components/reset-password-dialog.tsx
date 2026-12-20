import { useMutation } from '@tanstack/react-query';
import { AlertCircle, Check, Copy, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';

type Target = { id: string; name: string; email: string };

export function ResetPasswordDialog({
  user,
  onClose,
}: {
  user: Target | null;
  onClose: () => void;
}) {
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const mutation = useMutation({
    mutationFn: (id: string) =>
      api.post<{ temporaryPassword: string }>(`/system/users/${id}/reset-password`),
    onSuccess: (data) => setTemporaryPassword(data.temporaryPassword),
  });

  const close = () => {
    setTemporaryPassword(null);
    setCopied(false);
    mutation.reset();
    onClose();
  };

  const copy = async () => {
    if (!temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopied(true);
      toast.success('Kata sandi sementara disalin');
    } catch {
      toast.error('Gagal menyalin; salin manual dari kolom di atas');
    }
  };

  return (
    <Dialog open={user !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset kata sandi</DialogTitle>
          <DialogDescription>
            {temporaryPassword
              ? 'Berikan kata sandi sementara ini kepada pengguna. Kata sandi hanya ditampilkan sekali dan wajib diganti saat masuk.'
              : `${user?.name ?? ''} (${user?.email ?? ''}) akan dikeluarkan dari semua perangkat dan wajib membuat kata sandi baru saat masuk.`}
          </DialogDescription>
        </DialogHeader>

        {mutation.error && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{mutation.error.message}</AlertDescription>
          </Alert>
        )}

        {temporaryPassword && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="temp-password">Kata sandi sementara</Label>
            <div className="flex gap-2">
              <Input
                id="temp-password"
                readOnly
                value={temporaryPassword}
                className="font-mono"
                onFocus={(e) => e.currentTarget.select()}
              />
              <Button type="button" variant="outline" onClick={() => void copy()}>
                {copied ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                Salin
              </Button>
            </div>
          </div>
        )}

        <DialogFooter>
          {temporaryPassword ? (
            <Button type="button" onClick={close}>
              Selesai
            </Button>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={close}>
                Batal
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={!user || mutation.isPending}
                onClick={() => user && mutation.mutate(user.id)}
              >
                {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                Reset kata sandi
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
