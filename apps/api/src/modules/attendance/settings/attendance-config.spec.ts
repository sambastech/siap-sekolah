import { describe, expect, it } from '@jest/globals';
import { attendanceConfigSchema, parseAttendanceConfig } from './attendance-config.js';

describe('AttendanceConfig', () => {
  it('defaults to Monday–Saturday and same-day corrections', () => {
    expect(parseAttendanceConfig({})).toEqual({
      schoolDays: [1, 2, 3, 4, 5, 6],
      correctionDays: 0,
    });
    expect(parseAttendanceConfig(null)).toEqual({
      schoolDays: [1, 2, 3, 4, 5, 6],
      correctionDays: 0,
    });
  });

  it('falls back to defaults for invalid stored config', () => {
    expect(parseAttendanceConfig({ schoolDays: [0, 8], correctionDays: -1 })).toEqual({
      schoolDays: [1, 2, 3, 4, 5, 6],
      correctionDays: 0,
    });
  });

  it('sorts school days and rejects duplicates or empty lists', () => {
    expect(attendanceConfigSchema.parse({ schoolDays: [5, 1, 3] }).schoolDays).toEqual([1, 3, 5]);
    expect(attendanceConfigSchema.safeParse({ schoolDays: [1, 1] }).success).toBe(false);
    expect(attendanceConfigSchema.safeParse({ schoolDays: [] }).success).toBe(false);
  });
});
