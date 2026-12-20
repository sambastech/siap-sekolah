import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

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
import { errorText } from '@/lib/error-text';
import { PASSWORD_HINT } from '@/lib/password';

import { saApi } from '../sa-api';
import type { SaCreatedAccountResult } from '../sa-types';

export function SaAccountCreateDialog({
  saPath,
  open,
  onOpenChange,
  onCreated,
}: {
  saPath: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (res: SaCreatedAccountResult) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const createMutation = useMutation({
    mutationFn: () =>
      saApi.post<SaCreatedAccountResult>(saPath, '/accounts', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        ...(password.trim() ? { password: password.trim() } : {}),
      }),
    onSuccess: (res) => {
      setName('');
      setEmail('');
      setPassword('');
      onOpenChange(false);
      onCreated(res);
      toast.success('Akun Super Admin baru berhasil dibuat');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menambahkan akun Super Admin')),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tambah Akun Super Admin Internal</DialogTitle>
          <DialogDescription>
            Akun baru otomatis dilengkapi kunci 2FA TOTP yang ditampilkan satu kali setelah dibuat.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="sa-acc-name">Nama Lengkap</Label>
            <Input
              id="sa-acc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tim Operasional Sambastech"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sa-acc-email">Email</Label>
            <Input
              id="sa-acc-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ops@sambastech.web.id"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sa-acc-pwd">Kata Sandi Awal (Opsional)</Label>
            <Input
              id="sa-acc-pwd"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kosongkan untuk dibuat otomatis"
            />
            <p className="text-xs text-slate-500">{PASSWORD_HINT}</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {createMutation.isPending ? 'Membuat Akun...' : 'Buat Akun SA'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
