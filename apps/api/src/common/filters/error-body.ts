export interface ErrorBody {
  error: { code: string; message: string; details?: unknown[] };
}

export const UNSUPPORTED_MEDIA_TYPE_MESSAGE = 'Content-Type harus application/json';

export function errorBody(code: string, message: string, details?: unknown[]): ErrorBody {
  return { error: details === undefined ? { code, message } : { code, message, details } };
}
