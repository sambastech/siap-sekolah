import { isBlockedInDemoMode } from './demo-mode.guard.js';

describe('isBlockedInDemoMode', () => {
  it('memblokir seluruh rute platform (GET maupun mutasi)', () => {
    expect(isBlockedInDemoMode('GET', '/api/platform/overview')).toBe(true);
    expect(isBlockedInDemoMode('POST', '/api/platform/schools')).toBe(true);
    expect(isBlockedInDemoMode('GET', '/api/platform?page=1')).toBe(true);
  });

  it('memblokir ubah sandi staf maupun portal siswa', () => {
    expect(isBlockedInDemoMode('POST', '/api/auth/change-password')).toBe(true);
    expect(isBlockedInDemoMode('POST', '/api/portal/auth/change-password')).toBe(true);
  });

  it('memblokir mutasi user, role, modul, dan domain sistem', () => {
    expect(isBlockedInDemoMode('POST', '/api/system/users')).toBe(true);
    expect(isBlockedInDemoMode('PATCH', '/api/system/users/123')).toBe(true);
    expect(isBlockedInDemoMode('DELETE', '/api/system/users/123')).toBe(true);
    expect(isBlockedInDemoMode('POST', '/api/system/users/123/reset-password')).toBe(true);
    expect(isBlockedInDemoMode('PATCH', '/api/system/roles/123')).toBe(true);
    expect(isBlockedInDemoMode('PATCH', '/api/system/modules/finance')).toBe(true);
    expect(isBlockedInDemoMode('POST', '/api/domains/request')).toBe(true);
  });

  it('tetap mengizinkan GET daftar user/role/modul sistem', () => {
    expect(isBlockedInDemoMode('GET', '/api/system/users')).toBe(false);
    expect(isBlockedInDemoMode('GET', '/api/system/roles')).toBe(false);
    expect(isBlockedInDemoMode('GET', '/api/system/modules')).toBe(false);
  });

  it('tetap mengizinkan login dan seluruh mutasi modul operasional', () => {
    expect(isBlockedInDemoMode('POST', '/api/auth/login')).toBe(false);
    expect(isBlockedInDemoMode('POST', '/api/portal/auth/login')).toBe(false);
    expect(isBlockedInDemoMode('POST', '/api/core/students')).toBe(false);
    expect(isBlockedInDemoMode('POST', '/api/finance/payments')).toBe(false);
    expect(isBlockedInDemoMode('POST', '/api/attendance/records')).toBe(false);
    expect(isBlockedInDemoMode('POST', '/api/cbt/exams')).toBe(false);
  });
});
