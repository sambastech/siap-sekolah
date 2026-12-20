export type ApiErrorDetail = { field: string; messages: string[] };

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
};

type ErrorBody = { error?: { code?: unknown; message?: unknown; details?: unknown } };

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options;
  const hasBody = body !== undefined;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: hasBody
        ? { 'Content-Type': 'application/json', Accept: 'application/json' }
        : { Accept: 'application/json' },
      body: hasBody ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'Tidak dapat terhubung ke server');
  }

  if (!response.ok) {
    let parsed: ErrorBody | null;
    try {
      parsed = (await response.json()) as ErrorBody;
    } catch {
      parsed = null;
    }
    const err = parsed?.error;
    if (err && typeof err.code === 'string' && typeof err.message === 'string') {
      throw new ApiError(
        response.status,
        err.code,
        err.message,
        Array.isArray(err.details) ? (err.details as ApiErrorDetail[]) : undefined,
      );
    }
    throw new ApiError(
      response.status,
      `HTTP_${response.status}`,
      response.statusText || `Permintaan gagal (${response.status})`,
    );
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export type Paginated<T> = {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
  };
};

api.get = <T>(path: string, signal?: AbortSignal) => api<T>(path, { signal });
api.post = <T>(path: string, body?: unknown, signal?: AbortSignal) =>
  api<T>(path, { method: 'POST', body, signal });
api.patch = <T>(path: string, body?: unknown, signal?: AbortSignal) =>
  api<T>(path, { method: 'PATCH', body, signal });
api.put = <T>(path: string, body?: unknown, signal?: AbortSignal) =>
  api<T>(path, { method: 'PUT', body, signal });
api.delete = <T>(path: string, signal?: AbortSignal) => api<T>(path, { method: 'DELETE', signal });

export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: formData,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Tidak dapat terhubung ke server');
  }

  if (!response.ok) {
    let parsed: ErrorBody | null;
    try {
      parsed = (await response.json()) as ErrorBody;
    } catch {
      parsed = null;
    }
    const err = parsed?.error;
    if (err && typeof err.code === 'string' && typeof err.message === 'string') {
      throw new ApiError(response.status, err.code, err.message);
    }
    throw new ApiError(
      response.status,
      `HTTP_${response.status}`,
      response.statusText || `Permintaan gagal (${response.status})`,
    );
  }
  return (await response.json()) as T;
}

export async function apiDownload(path: string, fallbackFilename: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: 'GET',
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Tidak dapat terhubung ke server');
  }

  if (!response.ok) {
    let parsed: ErrorBody | null;
    try {
      parsed = (await response.json()) as ErrorBody;
    } catch {
      parsed = null;
    }
    const err = parsed?.error;
    throw new ApiError(
      response.status,
      typeof err?.code === 'string' ? err.code : `HTTP_${response.status}`,
      typeof err?.message === 'string' ? err.message : `Gagal mengunduh file (${response.status})`,
    );
  }

  const blob = await response.blob();
  const disp = response.headers.get('content-disposition') ?? '';
  const nameMatch = /filename="?([^";]+)"?/i.exec(disp);
  const filename = nameMatch?.[1] ?? fallbackFilename;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
