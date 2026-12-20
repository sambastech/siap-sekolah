export type SystemUser = {
  id: string;
  userId: string;
  email: string;
  name: string;
  status: 'ACTIVE' | 'INACTIVE';
  roles: {
    id: string;
    name: string;
    systemKey: string | null;
    scopeType: 'SCHOOL' | 'CLASSROOM' | string;
    scopeId: string | null;
    scopeName: string | null;
  }[];
};

export type SystemRole = {
  id: string;
  name: string;
  systemKey: string | null;
  isSystem: boolean;
  permissions: string[];
  userCount: number;
  classroomScopable: boolean;
};

export type PermissionItem = { code: string; moduleKey: string; label: string };

export type SystemModule = { key: string; name: string; subscribed: boolean; enabled: boolean };
