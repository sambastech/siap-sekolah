import { ClipboardList, LayoutDashboard, MapPin, Package, Warehouse } from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { AppModule } from '@/config/modules';
import type { ExtraRoute } from '@/config/extra-modules';

export const inventoryModule: AppModule = {
  key: 'inventory',
  name: 'Inventaris',
  icon: Warehouse,
  menus: [
    {
      label: 'Dashboard',
      path: '/inventory',
      group: 'dashboard',
      permission: 'inventory.item.read',
      icon: LayoutDashboard,
    },
    {
      label: 'Daftar barang',
      path: '/inventory/items',
      group: 'master',
      permission: 'inventory.item.read',
      icon: Package,
    },
    {
      label: 'Lokasi / ruangan',
      path: '/inventory/locations',
      group: 'master',
      permission: 'inventory.item.read',
      icon: MapPin,
    },
    {
      label: 'Laporan inventaris',
      path: '/inventory/reports',
      group: 'report',
      permission: 'inventory.item.read',
      icon: ClipboardList,
    },
  ],
};

export const inventoryPages: Record<string, RouteObject['lazy']> = {
  '/inventory': () => import('./pages/dashboard-page'),
  '/inventory/items': () => import('./pages/items-page'),
  '/inventory/locations': () => import('./pages/locations-page'),
  '/inventory/reports': () => import('./pages/reports-page'),
};

export const inventoryRoutes: ExtraRoute[] = [
  {
    path: '/inventory/items/:itemId',
    code: 'inventory.item.read',
    module: 'inventory',
    page: () => import('./pages/item-detail-page'),
  },
];
