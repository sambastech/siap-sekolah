import { checkDomainPointsTo, isAppDomain, type DnsResolver } from './domain-dns.js';

function resolver(records: Record<string, { cname?: string[]; a?: string[] }>): DnsResolver {
  const pick = (host: string, key: 'cname' | 'a') => {
    const v = records[host]?.[key];
    return v ? Promise.resolve(v) : Promise.reject(new Error('ENODATA'));
  };
  return {
    resolveCname: (h) => pick(h, 'cname'),
    resolve4: (h) => pick(h, 'a'),
  };
}

describe('domain-dns', () => {
  const app = 'simschool.web.id';

  it('isAppDomain mengenali domain utama dan subdomainnya', () => {
    expect(isAppDomain('simschool.web.id', app)).toBe(true);
    expect(isAppDomain('www.simschool.web.id', app)).toBe(true);
    expect(isAppDomain('SIMSCHOOL.web.id.', app)).toBe(true);
    expect(isAppDomain('notsimschool.web.id', app)).toBe(false);
    expect(isAppDomain('www.namasekolahanda.sch.id', app)).toBe(false);
  });

  it('lolos bila CNAME mengarah ke domain utama', async () => {
    const r = resolver({ 'www.sekolah.sch.id': { cname: ['simschool.web.id.'] } });
    const res = await checkDomainPointsTo('www.sekolah.sch.id', app, r);
    expect(res.ok).toBe(true);
    expect(res.cname).toEqual(['simschool.web.id']);
  });

  it('lolos bila A record sama dengan IP domain utama', async () => {
    const r = resolver({
      'sekolah.sch.id': { a: ['203.0.113.10'] },
      [app]: { a: ['203.0.113.10'] },
    });
    expect((await checkDomainPointsTo('sekolah.sch.id', app, r)).ok).toBe(true);
  });

  it('gagal bila DNS mengarah ke tempat lain atau belum ada', async () => {
    const r = resolver({
      'sekolah.sch.id': { a: ['198.51.100.7'] },
      'www.lain.sch.id': { cname: ['hosting-lain.com'] },
      [app]: { a: ['203.0.113.10'] },
    });
    const other = await checkDomainPointsTo('sekolah.sch.id', app, r);
    expect(other).toMatchObject({ ok: false, a: ['198.51.100.7'], expectedA: ['203.0.113.10'] });
    expect((await checkDomainPointsTo('www.lain.sch.id', app, r)).ok).toBe(false);
    expect((await checkDomainPointsTo('belum-ada.sch.id', app, r)).ok).toBe(false);
  });
});
