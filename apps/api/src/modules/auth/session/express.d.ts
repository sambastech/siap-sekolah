import type { Access } from '../../access/permissions/access.js';
import type { AuthSession } from './auth-session.js';

declare global {
  namespace Express {
    interface Request {
      authSession?: AuthSession;
      access?: Access;
    }
  }
}
