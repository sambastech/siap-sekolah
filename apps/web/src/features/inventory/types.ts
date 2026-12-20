export type InventoryCondition = 'GOOD' | 'MINOR_DAMAGE' | 'MAJOR_DAMAGE';

export type InventoryLocation = {
  id: string;
  name: string;
  description: string | null;
  itemCount: number;
};

export type InventoryItem = {
  id: string;
  code: string;
  name: string;
  category: string | null;
  location: { id: string; name: string } | null;
  quantity: number;
  unit: string;
  condition: InventoryCondition;
  acquiredAt: string | null;
  acquisitionCost: string | null;
  fundingSource: string | null;
  note: string | null;
  status: 'ACTIVE' | 'DISPOSED';
  disposedAt: string | null;
  disposalReason: string | null;
};

export type InventoryLog = {
  id: string;
  type: 'CREATE' | 'UPDATE' | 'MOVE' | 'CONDITION' | 'DISPOSE';
  fromValue: string | null;
  toValue: string | null;
  note: string | null;
  createdAt: string;
  createdBy: string | null;
};

export type InventoryItemDetail = InventoryItem & { logs: InventoryLog[] };

export type InventoryDashboard = {
  items: number;
  quantity: number;
  totalValue: string;
  byCondition: { condition: InventoryCondition; items: number; quantity: number }[];
  byLocation: { locationId: string | null; name: string; items: number; quantity: number }[];
  damaged: InventoryItem[];
};
