import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatDateTimeWib } from '@/features/core/types';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  schoolName: string;
  read: boolean;
  createdAt: string;
};

type NotificationList = { unreadCount: number; items: NotificationItem[] };

type Endpoint = '/notifications' | '/platform/notifications';

const POLL_MS = 60_000;

export function NotificationBell({
  endpoint,
  className,
}: {
  endpoint: Endpoint;
  className?: string;
}) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const queryKey = ['notifications', endpoint];

  const { data } = useQuery({
    queryKey,
    queryFn: () => api.get<NotificationList>(endpoint),
    refetchInterval: POLL_MS,
    refetchOnWindowFocus: true,
  });

  const readMut = useMutation({
    mutationFn: (ids?: string[]) => api.post(`${endpoint}/read`, ids ? { ids } : {}),
    onSettled: () => qc.invalidateQueries({ queryKey }),
  });

  const unread = data?.unreadCount ?? 0;
  const items = data?.items ?? [];

  const openItem = (n: NotificationItem) => {
    if (!n.read) readMut.mutate([n.id]);
    setOpen(false);
    if (n.link) void navigate(n.link);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn('relative size-11 md:size-9', className)}
          aria-label={unread > 0 ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'}
          data-testid="notification-bell"
        >
          <Bell aria-hidden="true" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-2xs leading-4 font-semibold text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
          <span className="text-sm font-semibold">Notifikasi</span>
          {unread > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
              onClick={() => readMut.mutate(undefined)}
            >
              <CheckCheck className="size-3.5" aria-hidden="true" />
              Tandai semua dibaca
            </Button>
          )}
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Belum ada notifikasi.
          </p>
        ) : (
          <ul className="max-h-96 overflow-y-auto">
            {items.map((n) => (
              <li key={n.id} className="border-b last:border-b-0">
                <button
                  type="button"
                  onClick={() => openItem(n)}
                  className={cn(
                    'flex w-full gap-3 px-4 py-3 text-left hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none',
                    !n.read && 'bg-primary/5',
                  )}
                >
                  <span
                    className={cn(
                      'mt-1.5 size-2 shrink-0 rounded-full',
                      n.read ? 'bg-transparent' : 'bg-primary',
                    )}
                    aria-hidden="true"
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className={cn('text-sm', !n.read && 'font-semibold')}>{n.title}</span>
                    <span className="text-xs break-words text-muted-foreground">{n.body}</span>
                    <span className="text-2xs text-muted-foreground">
                      {formatDateTimeWib(n.createdAt)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
