import { BadRequestException } from '@nestjs/common';

import { normalizePpdbDocType, PPDB_DOC_TYPES } from './ppdb-documents.util.js';

describe('normalizePpdbDocType', () => {
  it('accepts document types for every level (akta & KK for TK/SD, SKL & rapor for SMP+)', () => {
    for (const t of PPDB_DOC_TYPES) expect(normalizePpdbDocType(t)).toBe(t);
  });

  it('rejects unknown types', () => {
    expect(() => normalizePpdbDocType('IJAZAH_PALSU')).toThrow(BadRequestException);
    expect(() => normalizePpdbDocType(undefined)).toThrow(BadRequestException);
  });
});
