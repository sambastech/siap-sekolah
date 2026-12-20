import type { INestApplication } from '@nestjs/common';
import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import {
  ApplicationConfig,
  DiscoveryModule,
  DiscoveryService,
  MetadataScanner,
  Reflector,
} from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { ALLOW_PASSWORD_CHANGE_PENDING_KEY } from '../src/common/decorators/allow-password-change-pending.decorator.js';
import { IS_PUBLIC_KEY } from '../src/common/decorators/public.decorator.js';
import { REQUIRED_MODULES_KEY } from '../src/common/decorators/require-module.decorator.js';
import { REQUIRED_PERMISSIONS_KEY } from '../src/common/decorators/require-permission.decorator.js';
import { SESSION_ONLY_KEY } from '../src/common/decorators/session-only.decorator.js';
import { permissionModule } from '../src/modules/access/permissions/access.service.js';
import type { ModuleKey, PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { disconnectTestPrisma } from './db.js';

/* eslint-disable @typescript-eslint/no-unsafe-function-type */

interface RouteInfo {
  route: string;
  problem: string | null;
  kind: string;
}

const joinPath = (...parts: string[]): string =>
  '/' +
  parts
    .flatMap((p) => p.split('/'))
    .filter(Boolean)
    .join('/');

function firstPath(value: unknown): string {
  if (Array.isArray(value)) return String(value[0] ?? '');
  return typeof value === 'string' ? value : '';
}

describe('route audit (real AppModule)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DiscoveryModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterAll(async () => {
    await app.close();
    await disconnectTestPrisma();
  });

  it('registers the global guards in the order Session -> RateLimit -> Module -> Permission', () => {
    const names = app
      .get(ApplicationConfig)
      .getGlobalGuards()
      .map((g) => g.constructor.name);
    expect(names).toEqual([
      'DemoModeGuard',
      'SessionGuard',
      'RateLimitGuard',
      'ModuleGuard',
      'PermissionGuard',
    ]);
  });

  it('every route is @Public, @SessionOnly, or has both @RequireModule and @RequirePermission', () => {
    const discovery = app.get(DiscoveryService);
    const scanner = app.get(MetadataScanner);
    const reflector = app.get(Reflector);
    const routes: RouteInfo[] = [];
    const allowedWhilePasswordChangePending: string[] = [];

    for (const wrapper of discovery.getControllers()) {
      const controller = wrapper.metatype as Function | null;
      if (!controller) continue;
      const base = firstPath(Reflect.getMetadata(PATH_METADATA, controller));
      const proto = controller.prototype as Record<string, unknown>;

      for (const name of scanner.getAllMethodNames(proto)) {
        const handler = proto[name] as Function;
        const path = Reflect.getMetadata(PATH_METADATA, handler) as unknown;
        if (path === undefined) continue;
        const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod;
        const route = `${RequestMethod[method]} ${joinPath('api', base, firstPath(path))}`;

        const targets = [handler, controller];
        if (reflector.getAllAndOverride<boolean>(ALLOW_PASSWORD_CHANGE_PENDING_KEY, targets)) {
          allowedWhilePasswordChangePending.push(route);
        }
        const isPublic = reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets) === true;
        const sessionOnly =
          reflector.getAllAndOverride<boolean>(SESSION_ONLY_KEY, targets) === true;
        const modules =
          reflector.getAllAndOverride<ModuleKey[] | undefined>(REQUIRED_MODULES_KEY, targets) ?? [];
        const permissions =
          reflector.getAllAndOverride<PermissionCode[] | undefined>(
            REQUIRED_PERMISSIONS_KEY,
            targets,
          ) ?? [];
        const guarded = modules.length > 0 || permissions.length > 0;

        let problem: string | null = null;
        const declared = [isPublic, sessionOnly, guarded].filter(Boolean).length;
        if (declared === 0) problem = 'no access decorator';
        else if (declared > 1) problem = 'mixes @Public / @SessionOnly / @Require*';
        else if (guarded && (modules.length === 0 || permissions.length === 0)) {
          problem = 'needs both @RequireModule and @RequirePermission';
        } else if (guarded) {
          for (const code of permissions) {
            const owner = permissionModule(code);
            if (!owner) problem = `unknown permission ${code}`;
            else if (owner !== 'core' && !modules.includes(owner)) {
              problem = `permission ${code} belongs to module ${owner}, not in @RequireModule`;
            }
          }
        }
        const kind = isPublic
          ? 'public'
          : sessionOnly
            ? 'session'
            : `module=${modules.join('+')} perm=${permissions.join('+')}`;
        routes.push({ route, problem, kind });
      }
    }

    console.log(
      `Route audit checked ${routes.length} routes:\n` +
        routes
          .map((r) => `  ${r.route.padEnd(28)} ${r.kind}${r.problem ? `  <-- ${r.problem}` : ''}`)
          .join('\n'),
    );

    expect(routes.filter((r) => r.problem)).toEqual([]);
    expect(routes.map((r) => r.route)).toEqual(
      expect.arrayContaining([
        'GET /api/health',
        'POST /api/auth/login',
        'POST /api/auth/logout',
        'GET /api/me',
      ]),
    );
    expect(allowedWhilePasswordChangePending.sort()).toEqual([
      'GET /api/me',
      'POST /api/auth/change-password',
      'POST /api/auth/impersonate/stop',
      'POST /api/auth/logout',
    ]);
  });
});
