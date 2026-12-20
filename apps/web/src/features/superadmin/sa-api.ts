import { api, apiDownload } from '@/lib/api';

export function saUrl(saPath: string, subPath: string): string {
  const cleanBase = saPath.replace(/^\/+|\/+$/g, '');
  const cleanSub = subPath.startsWith('/') ? subPath : `/${subPath}`;
  return `/${cleanBase}/sa${cleanSub}`;
}

export const saApi = {
  get<T>(saPath: string, subPath: string, signal?: AbortSignal): Promise<T> {
    return api.get<T>(saUrl(saPath, subPath), signal);
  },
  post<T>(saPath: string, subPath: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    return api.post<T>(saUrl(saPath, subPath), body, signal);
  },
  put<T>(saPath: string, subPath: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    return api.put<T>(saUrl(saPath, subPath), body, signal);
  },
  patch<T>(saPath: string, subPath: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    return api.patch<T>(saUrl(saPath, subPath), body, signal);
  },
  delete<T>(saPath: string, subPath: string, signal?: AbortSignal): Promise<T> {
    return api.delete<T>(saUrl(saPath, subPath), signal);
  },
  download(saPath: string, subPath: string, fallbackFilename: string): Promise<void> {
    return apiDownload(saUrl(saPath, subPath), fallbackFilename);
  },
};
