import { isDemoResetEnabled } from './demo-reset.service.js';

describe('isDemoResetEnabled', () => {
  it('nonaktif jika DEMO_MODE=false meski interval > 0', () => {
    expect(isDemoResetEnabled({ DEMO_MODE: false, DEMO_RESET_INTERVAL_HOURS: 4 })).toBe(false);
  });

  it('nonaktif jika interval = 0 meski DEMO_MODE=true', () => {
    expect(isDemoResetEnabled({ DEMO_MODE: true, DEMO_RESET_INTERVAL_HOURS: 0 })).toBe(false);
  });

  it('aktif hanya jika DEMO_MODE=true dan interval > 0', () => {
    expect(isDemoResetEnabled({ DEMO_MODE: true, DEMO_RESET_INTERVAL_HOURS: 4 })).toBe(true);
    expect(isDemoResetEnabled({ DEMO_MODE: true, DEMO_RESET_INTERVAL_HOURS: 24 })).toBe(true);
  });
});
