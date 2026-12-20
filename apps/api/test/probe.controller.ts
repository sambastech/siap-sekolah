import { Controller, Get } from '@nestjs/common';
import { CurrentSession } from '../src/common/decorators/current-session.decorator.js';
import { Public } from '../src/common/decorators/public.decorator.js';
import { SessionOnly } from '../src/common/decorators/session-only.decorator.js';
import type { AuthSession } from '../src/modules/auth/session/auth-session.js';

@Controller('test-probe')
export class ProbeController {
  @SessionOnly()
  @Get()
  whoami(@CurrentSession() session: AuthSession): AuthSession {
    return session;
  }

  @Public()
  @Get('public')
  open(): { ok: true } {
    return { ok: true };
  }
}
