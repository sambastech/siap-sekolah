import { parseCookies } from './cookies.js';

describe('parseCookies', () => {
  it('returns empty for missing header', () => {
    expect(parseCookies()).toEqual({});
    expect(parseCookies('')).toEqual({});
  });

  it('parses multiple cookies and trims', () => {
    expect(parseCookies('a=1; b = 2 ;c=3')).toEqual({ a: '1', b: '2', c: '3' });
  });

  it('splits on the first = only', () => {
    expect(parseCookies('sid=abc=def==')).toEqual({ sid: 'abc=def==' });
  });

  it('decodes percent-encoding and tolerates malformed sequences', () => {
    expect(parseCookies('a=%41%20b; bad=%E0%A4%A')).toEqual({ a: 'A b', bad: '%E0%A4%A' });
  });

  it('ignores parts without =, and keeps the first duplicate', () => {
    expect(parseCookies('junk; a=1; a=2')).toEqual({ a: '1' });
  });
});
