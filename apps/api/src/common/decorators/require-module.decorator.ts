import type { ModuleKey } from '../../modules/access/permissions/permissions.js';
import { appendMetadata } from './append-metadata.js';

export const REQUIRED_MODULES_KEY = 'access:requiredModules';

export const RequireModule = (key: ModuleKey): MethodDecorator & ClassDecorator =>
  appendMetadata<ModuleKey>(REQUIRED_MODULES_KEY, key);
