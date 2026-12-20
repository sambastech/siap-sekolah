export interface PlatformOverview {
  totalSchools: number;
  activeSubscriptions: number;
  expiringSoonSubscriptions: number;
}

export interface PlatformSubscriptionItem {
  moduleKey: string;
  status: string;
  startsAt: string;
  endsAt: string | null;
  moduleEnabled: boolean;
}

export interface PlatformSchoolListItem {
  id: string;
  name: string;
  slug: string | null;
  npsn: string | null;
  timezone: string;
  institutionType: string;
  status: 'ACTIVE' | 'SUSPENDED';
  suspendedReason: string | null;
  suspendedAt: string | null;
  createdAt: string;
  activeStudents: number;
  lastActiveAt: string | null;
  subscriptions: PlatformSubscriptionItem[];
}

export interface PlatformAnalytics {
  newSchoolsByMonth: { month: string; count: number }[];
  moduleAdoption: { moduleKey: string; activeSchools: number }[];
  schoolsByLevel: { institutionType: string; count: number }[];
  usage: {
    totalSchools: number;
    activeStudents: number;
    activeSchools7d: number;
    activeSchools30d: number;
    suspendedSchools: number;
  };
  expiringSubscriptions: {
    schoolId: string;
    schoolName: string;
    moduleKey: string;
    endsAt: string;
  }[];
  inactiveSchools: { schoolId: string; schoolName: string; lastActiveAt: string | null }[];
}

export interface PlatformSchoolUser {
  schoolUserId: string;
  userId: string;
  name: string;
  email: string;
  status: string;
  userStatus: string;
  mustChangePassword: boolean;
  roles: string[];
  isPlatformAdmin: boolean;
  otherSchools: number;
  lastSeenAt: string | null;
}

export interface PlatformModulePrice {
  moduleKey: string;
  name: string;
  monthlyPrice: string;
}

export interface PlatformActivityItem {
  id: string;
  createdAt: string;
  action: string;
  entity: string;
  entityId: string | null;
  schoolId: string;
  schoolName: string;
  user: { id: string; name: string; email: string } | null;
  userName: string | null;
  ip: string | null;
  userAgent: string | null;
  device: string | null;
  location: string | null;
  before: unknown;
  after: unknown;
}

export interface PlatformActivityOptions {
  schools: { id: string; name: string }[];
  entities: string[];
}

export interface PlatformSchoolDetail extends PlatformSchoolListItem {
  latitude: number | null;
  longitude: number | null;
  locationSource: string | null;
  address: string | null;
  customDomain: string | null;
  customDomainVerifiedAt: string | null;
  customDomainRequestedAt: string | null;
  appDomain: string;
  appDomainIps: string[];
}

export interface PlatformMapPoint {
  schoolId: string;
  name: string;
  institutionType: string;
  status: 'ACTIVE' | 'SUSPENDED';
  activeStudents: number;
  latitude: number;
  longitude: number;
  locationSource: string | null;
}

export interface PlatformMap {
  points: PlatformMapPoint[];
  withoutLocation: number;
  geocodable: number;
}

export interface GeocodeResult {
  processed: number;
  found: number;
  notFound: number;
  remaining: number;
}
