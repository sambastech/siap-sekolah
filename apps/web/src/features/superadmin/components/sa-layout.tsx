import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import {
  Building2,
  ClipboardList,
  CreditCard,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ScrollText,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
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
import { isValidPassword, PASSWORD_HINT, PASSWORD_RULE_MESSAGE } from '@/lib/password';
import { BRAND } from '@/lib/site-host';

import { saApi } from '../sa-api';
import type { SaOverview, SaProfile } from '../sa-types';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', path: 'dashboard', icon: LayoutDashboard },
  { key: 'signups', label: 'Pendaftaran', path: 'signups', icon: ClipboardList },
  { key: 'schools', label: 'Sekolah', path: 'schools', icon: Building2 },
  { key: 'subscriptions', label: 'Paket & Langganan', path: 'subscriptions', icon: CreditCard },
  { key: 'invoices', label: 'Invoice', path: 'invoices', icon: FileText },
  { key: 'whatsapp', label: 'WhatsApp & Template', path: 'whatsapp', icon: MessageSquare },
  { key: 'audit-logs', label: 'Audit Log', path: 'audit-logs', icon: ScrollText },
  { key: 'settings', label: 'Pengaturan', path: 'settings', icon: Settings },
] as const;

export function SaLayout({
  saPath,
  me,
  activeSection,
  children,
}: {
  saPath: string;
  me: SaProfile;
  activeSection: string;
  children: ReactNode;
}) {
  const qc = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');

  const { data: overview } = useQuery({
    queryKey: ['sa', saPath, 'overview'],
    queryFn: ({ signal }) => saApi.get<SaOverview>(saPath, '/analytics/overview', signal),
    staleTime: 60_000,
  });

  const logoutMutation = useMutation({
    mutationFn: () => saApi.post<void>(saPath, '/auth/logout'),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ['sa', saPath] });
      toast.success('Berhasil keluar dari Panel Super Admin');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal keluar dari sesi')),
  });

  const changePwdMutation = useMutation({
    mutationFn: (payload: { currentPassword: string; newPassword: string }) =>
      saApi.post<void>(saPath, '/auth/change-password', payload),
    onSuccess: () => {
      toast.success('Kata sandi berhasil diperbarui. Sesi lain telah dicabut.');
      setPwdOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdError('');
    },
    onError: (err) => setPwdError(errorText(err, 'Gagal mengubah kata sandi')),
  });

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPwdError('');
    if (!currentPassword) {
      setPwdError('Kata sandi saat ini wajib diisi');
      return;
    }
    if (!isValidPassword(newPassword)) {
      setPwdError(PASSWORD_RULE_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Konfirmasi kata sandi baru tidak cocok');
      return;
    }
    changePwdMutation.mutate({ currentPassword, newPassword });
  };

  const pendingSignups = overview?.pendingSignupsCount ?? 0;
  const unpaidInvoices = overview?.unpaidInvoicesCount ?? 0;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#0f172a] via-[#131d3b] to-[#172554] text-slate-100">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link
          to={`/${saPath}/dashboard`}
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5"
        >
          <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-400/40">
            <ShieldCheck className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-white">{BRAND.name}</div>
            <div className="text-[11px] font-medium text-indigo-200/80">SaaS Operations</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Tutup menu"
        >
          <X className="size-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menu Super Admin">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.key;
          const badgeCount =
            item.key === 'signups' ? pendingSignups : item.key === 'invoices' ? unpaidInvoices : 0;

          return (
            <Link
              key={item.key}
              to={`/${saPath}/${item.path}`}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-[#4f46e5] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white',
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              {badgeCount > 0 && (
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30 tabular-nums">
                  {badgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-lg bg-white/6 p-3">
          <div className="truncate text-xs font-semibold text-white">{me.name}</div>
          <div className="truncate text-[11px] text-slate-300">{me.email}</div>
          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPwdError('');
                setPwdOpen(true);
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-white/15"
            >
              <KeyRound className="size-3.5" />
              Sandi
            </button>
            <button
              type="button"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-rose-500/20 px-2.5 py-1.5 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/30 disabled:opacity-50"
            >
              <LogOut className="size-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[85vw] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Buka navigasi"
            >
              <Menu className="size-5" />
            </button>
            <span className="text-sm font-semibold text-slate-700">
              {NAV_ITEMS.find((n) => n.key === activeSection)?.label ?? 'Detail Sekolah'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 sm:inline-flex">
              2FA Aktif
            </span>
            <span className="hidden sm:inline">{me.email}</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>

      <Dialog open={pwdOpen} onOpenChange={setPwdOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ubah Kata Sandi Super Admin</DialogTitle>
            <DialogDescription>
              Setelah sandi diubah, seluruh sesi login pada perangkat lain akan dicabut otomatis.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {pwdError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {pwdError}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="sa-cur-pwd">Kata Sandi Saat Ini</Label>
              <Input
                id="sa-cur-pwd"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sa-new-pwd">Kata Sandi Baru</Label>
              <Input
                id="sa-new-pwd"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <p className="text-xs text-slate-500">{PASSWORD_HINT}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sa-cfm-pwd">Konfirmasi Kata Sandi Baru</Label>
              <Input
                id="sa-cfm-pwd"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPwdOpen(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                disabled={changePwdMutation.isPending}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                {changePwdMutation.isPending ? 'Menyimpan...' : 'Simpan Kata Sandi'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
