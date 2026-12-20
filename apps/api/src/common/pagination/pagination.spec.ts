import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { PaginationQueryDto, paginated, toPrismaPage } from './pagination.js';

const parse = (raw: object): { dto: PaginationQueryDto; valid: boolean } => {
  const dto = plainToInstance(PaginationQueryDto, raw);
  return { dto, valid: validateSync(dto).length === 0 };
};

describe('PaginationQueryDto', () => {
  it('defaults to page 1, pageSize 20', () => {
    const { dto, valid } = parse({});
    expect(valid).toBe(true);
    expect(dto).toMatchObject({ page: 1, pageSize: 20 });
  });

  it('coerces strings and accepts bounds', () => {
    expect(parse({ page: '3', pageSize: '100' })).toMatchObject({
      valid: true,
      dto: { page: 3, pageSize: 100 },
    });
    expect(parse({ pageSize: '1' }).valid).toBe(true);
  });

  it.each([
    { page: '0' },
    { page: '-1' },
    { page: '1.5' },
    { pageSize: '0' },
    { pageSize: '101' },
    { page: 'x' },
  ])('rejects %p', (raw) => {
    expect(parse(raw).valid).toBe(false);
  });
});

describe('toPrismaPage / paginated', () => {
  it('computes skip and take', () => {
    expect(toPrismaPage({ page: 1, pageSize: 20 })).toEqual({ skip: 0, take: 20 });
    expect(toPrismaPage({ page: 3, pageSize: 10 })).toEqual({ skip: 20, take: 10 });
  });

  it('wraps data with meta', () => {
    expect(paginated(['a'], 41, { page: 2, pageSize: 20 })).toEqual({
      data: ['a'],
      meta: { page: 2, pageSize: 20, total: 41 },
    });
  });
});
