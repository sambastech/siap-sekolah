import { ArrowLeftRight, Building2 } from 'lucide-react';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMe } from '@/features/auth/use-me';
import { useMySchools, useSwitchSchool } from '@/features/auth/use-switch-school';

/**
 * Compact school switcher inside the main app sidebar header (NOT inside the profile dropdown).
 * Hidden automatically when the user only belongs to 1 school.
 */
export function SchoolSwitcherSelect() {
  const { data: me } = useMe();
  const { data: schools = [] } = useMySchools(!!me);
  const switchMut = useSwitchSchool();

  if (!me || schools.length <= 1) return null;

  return (
    <Select
      value={me.school.id}
      disabled={switchMut.isPending}
      onValueChange={(nextId) => {
        if (nextId !== me.school.id) {
          switchMut.mutate(nextId);
        }
      }}
    >
      <SelectTrigger
        aria-label="Beralih sekolah"
        className="h-9 w-full border-sidebar-border bg-sidebar-accent/40 text-sidebar-foreground hover:bg-sidebar-accent"
      >
        <div className="flex min-w-0 items-center gap-2">
          <ArrowLeftRight className="size-3.5 shrink-0 opacity-80" aria-hidden="true" />
          <SelectValue placeholder="Pilih sekolah" />
        </div>
      </SelectTrigger>
      <SelectContent>
        {schools.map((s) => (
          <SelectItem key={s.id} value={s.id}>
            {s.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Sidebar menu group for Panel Pengelola so admins can jump straight into any accessible school.
 */
export function PlatformSchoolSwitchGroup() {
  const { data: me } = useMe();
  const { data: schools = [] } = useMySchools(!!me);
  const switchMut = useSwitchSchool();
  const { isMobile, setOpenMobile } = useSidebar();

  if (!me || schools.length === 0) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel className="text-2xs tracking-wide text-sidebar-foreground/70 uppercase">
        Beralih ke Sekolah
      </SidebarGroupLabel>
      <SidebarMenu>
        {schools.map((s) => (
          <SidebarMenuItem key={s.id}>
            <SidebarMenuButton
              disabled={switchMut.isPending}
              className="h-10 md:h-9"
              onClick={() => {
                if (isMobile) setOpenMobile(false);
                switchMut.mutate(s.id);
              }}
            >
              <Building2 aria-hidden="true" />
              <span className="truncate">{s.name}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
