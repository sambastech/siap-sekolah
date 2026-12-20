import type { InstitutionType } from '@/lib/institution';

export type AuthUser = { id: string; name: string; email: string };

export type LoginInput = { email: string; password: string };

export type LoginResult = { user: AuthUser; school: { id: string; name: string } };

export type Me = {
  mustChangePassword: boolean;
  isPlatformAdmin?: boolean;
  user: AuthUser;
  school: {
    id: string;
    name: string;
    timezone: string;
    logoUrl: string | null;
    primaryColor: string | null;
    accentColor: string | null;
    institutionType?: InstitutionType;
    status?: 'ACTIVE' | 'SUSPENDED';
    suspendedReason?: string | null;
  };
  modules: { key: string; name: string }[];
  permissions: string[];
  impersonation?: {
    active: true;
    expiresAt: string | null;
  };
};

export type ChangePasswordInput = { currentPassword: string; newPassword: string };
