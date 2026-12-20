import { promises as dns } from 'node:dns';

export interface DnsResolver {
  resolveCname(host: string): Promise<string[]>;
  resolve4(host: string): Promise<string[]>;
}

export interface DomainDnsCheck {
  ok: boolean;
  cname: string[];
  a: string[];
  expectedA: string[];
}

const safe = async (fn: () => Promise<string[]>): Promise<string[]> => {
  try {
    return await fn();
  } catch {
    return [];
  }
};

const normalize = (h: string) => h.toLowerCase().replace(/\.$/, '');

export function isAppDomain(domain: string, appDomain: string): boolean {
  const d = normalize(domain);
  const app = normalize(appDomain).replace(/^www\./, '');
  return d === app || d.endsWith(`.${app}`);
}

export async function checkDomainPointsTo(
  domain: string,
  appDomain: string,
  resolver: DnsResolver = dns,
): Promise<DomainDnsCheck> {
  const [cname, a, expectedA] = await Promise.all([
    safe(() => resolver.resolveCname(domain)),
    safe(() => resolver.resolve4(domain)),
    safe(() => resolver.resolve4(appDomain)),
  ]);
  const cnameOk = cname.some((c) => isAppDomain(c, appDomain));
  const aOk = a.length > 0 && a.some((ip) => expectedA.includes(ip));
  return { ok: cnameOk || aOk, cname: cname.map(normalize), a, expectedA };
}

export async function resolveAppDomainIps(appDomain: string): Promise<string[]> {
  const resolver = new dns.Resolver({ timeout: 2000, tries: 1 });
  return safe(() => resolver.resolve4(appDomain));
}
