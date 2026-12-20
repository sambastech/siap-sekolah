import { api, apiDownload, type Paginated } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type {
  InventoryDashboard,
  InventoryItem,
  InventoryItemDetail,
  InventoryLocation,
} from './types';

export type ItemsParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  locationId?: string;
  category?: string;
  condition?: string;
  status?: string;
};

export const getDashboard = () => api.get<InventoryDashboard>('/inventory/dashboard');

export const listLocations = () => api.get<InventoryLocation[]>('/inventory/locations');

export const saveLocation = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.patch<InventoryLocation>(`/inventory/locations/${id}`, body)
    : api.post<InventoryLocation>('/inventory/locations', body);

export const deleteLocation = (id: string) =>
  api.delete<{ ok: true }>(`/inventory/locations/${id}`);

export const listItems = (p: ItemsParams) =>
  api.get<Paginated<InventoryItem> & { categories: string[] }>(`/inventory/items${toQuery(p)}`);

export const getItem = (id: string) => api.get<InventoryItemDetail>(`/inventory/items/${id}`);

export const saveItem = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.patch<InventoryItem>(`/inventory/items/${id}`, body)
    : api.post<InventoryItem>('/inventory/items', body);

export const disposeItem = (id: string, reason: string) =>
  api.post<InventoryItem>(`/inventory/items/${id}/dispose`, { reason });

export const exportItems = (p: ItemsParams) =>
  apiDownload(
    `/inventory/items/export${toQuery({ ...p, page: undefined, pageSize: undefined })}`,
    'inventaris.xlsx',
  );
