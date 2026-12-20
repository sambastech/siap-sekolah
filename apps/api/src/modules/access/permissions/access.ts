import type { ModuleKey, PermissionCode } from './permissions.js';

export interface AccessScope {
  type: 'SCHOOL' | 'CLASSROOM' | 'CHILD' | 'SELF';
  id: string | null;
}

export interface PermissionScope {
  all: boolean;
  classroomIds: ReadonlySet<string>;
}

export interface Access {
  userId: string;
  schoolId: string;
  schoolUserId: string;
  permissions: ReadonlySet<PermissionCode>;
  modules: ReadonlySet<ModuleKey>;
  schoolSuspended: boolean;
  scopes: readonly AccessScope[];
  has(code: PermissionCode): boolean;
  scopeFor(code: PermissionCode): PermissionScope;
  canAccessClassroom(code: PermissionCode, classroomId: string): boolean;
}
