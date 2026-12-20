import { useEffect } from 'react';
import { useNavigate } from 'react-router';

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { visibleMenus, visibleModules, visibleSystemMenus } from '@/config/navigation';
import { useMe } from '@/features/auth/use-me';

export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: me } = useMe();
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  if (!me) return null;

  const go = (path: string) => {
    onOpenChange(false);
    void navigate(path);
  };
  const system = visibleSystemMenus(me);

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Cari menu"
      description="Cari dan buka menu"
    >
      <Command>
        <CommandInput placeholder="Cari menu…" />
        <CommandList>
          <CommandEmpty>Tidak ada hasil.</CommandEmpty>
          {visibleModules(me).map((module) => (
            <CommandGroup key={module.key} heading={module.name}>
              {visibleMenus(module, me).map((menu) => (
                <CommandItem
                  key={menu.path}
                  value={`${module.name} ${menu.label}`}
                  onSelect={() => go(menu.path)}
                  className="min-h-11"
                >
                  <menu.icon aria-hidden="true" />
                  {menu.label}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          {system.length > 0 && (
            <CommandGroup heading="Sistem">
              {system.map((menu) => (
                <CommandItem
                  key={menu.path}
                  value={`Sistem ${menu.label}`}
                  onSelect={() => go(menu.path)}
                  className="min-h-11"
                >
                  <menu.icon aria-hidden="true" />
                  {menu.label}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
