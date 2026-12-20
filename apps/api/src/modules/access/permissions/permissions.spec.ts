import { DEFAULT_ROLES } from './default-roles.js';
import { MODULES, PERMISSIONS, PERMISSION_CODES } from './permissions.js';

describe('permission registry', () => {
  it('has unique codes', () => {
    expect(new Set(PERMISSION_CODES).size).toBe(PERMISSION_CODES.length);
  });

  it('uses the modul.resource.aksi format', () => {
    for (const code of PERMISSION_CODES) {
      expect(code).toMatch(/^[a-z_]+\.[a-z_]+\.[a-z_]+$/);
    }
  });

  it('maps the code prefix to the right module', () => {
    for (const p of PERMISSIONS) {
      const prefix = p.code.split('.')[0];
      expect([
        'core',
        'system',
        'finance',
        'blog',
        'attendance',
        'ppdb',
        'savings',
        'hris',
        'discipline',
        'library',
        'guestbook',
        'inventory',
        'evoting',
        'academic',
        'cbt',
        'letters',
        'safety',
        'habits',
        'alumni',
        'pkl',
      ]).toContain(prefix);
      expect(p.moduleKey).toBe(prefix === 'system' ? 'core' : prefix);
    }
  });

  it('only references existing modules', () => {
    const keys = MODULES.map((m) => m.key as string);
    for (const p of PERMISSIONS) {
      expect(keys).toContain(p.moduleKey);
    }
  });
});

describe('default roles', () => {
  it('gives admin every permission', () => {
    const admin = DEFAULT_ROLES.find((r) => r.systemKey === 'admin');
    expect([...(admin?.permissions ?? [])].sort()).toEqual([...PERMISSION_CODES].sort());
  });

  it('only references existing permissions', () => {
    const known = new Set<string>(PERMISSION_CODES);
    for (const role of DEFAULT_ROLES) {
      for (const code of role.permissions) {
        expect(known.has(code)).toBe(true);
      }
    }
  });

  it('maps attendance permissions to the built-in roles (D24)', () => {
    const perms = (key: string) =>
      (DEFAULT_ROLES.find((r) => r.systemKey === key)?.permissions ?? []).filter((c) =>
        c.startsWith('attendance.'),
      );
    expect([...perms('admin_staff')].sort()).toEqual([
      'attendance.record.read',
      'attendance.record.write',
      'attendance.report.read',
    ]);
    expect([...perms('principal')].sort()).toEqual([
      'attendance.record.read',
      'attendance.report.export',
      'attendance.report.read',
    ]);
    expect(perms('treasurer')).toEqual([]);
  });

  it('has no duplicate permissions inside a role', () => {
    for (const role of DEFAULT_ROLES) {
      expect(new Set(role.permissions).size).toBe(role.permissions.length);
    }
  });
});
