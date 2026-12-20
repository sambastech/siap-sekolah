export interface SystemUserView {
  id: string;
  userId: string;
  email: string;
  name: string;
  status: string;
  roles: {
    id: string;
    name: string;
    systemKey: string | null;
    scopeType: string;
    scopeId: string | null;
    scopeName: string | null;
  }[];
}

export interface ResolvedAssignment {
  roleId: string;
  scopeType: 'SCHOOL' | 'CLASSROOM';
  scopeId: string | null;
}

export interface ResetPasswordResult {
  temporaryPassword: string;
}

export interface SystemRoleView {
  id: string;
  name: string;
  systemKey: string | null;
  isSystem: boolean;
  permissions: string[];
  userCount: number;
  classroomScopable: boolean;
}

export interface PermissionItemView {
  code: string;
  moduleKey: string;
  label: string;
}

export interface SystemModuleView {
  key: string;
  name: string;
  subscribed: boolean;
  enabled: boolean;
}
