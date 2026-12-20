export type GuestVisit = {
  id: string;
  name: string;
  institution: string | null;
  phone: string | null;
  purpose: string;
  meetWith: string | null;
  teacher: { id: string; name: string } | null;
  visitorCount: number;
  arrivedAt: string;
  leftAt: string | null;
  source: 'DESK' | 'SELF';
  note: string | null;
  recordedBy: string | null;
};

export type GuestbookDashboard = {
  today: string;
  todayCount: number;
  inside: number;
  month: number;
  lastSevenDays: { date: string; count: number }[];
  todayVisits: GuestVisit[];
};

export type GuestbookConfig = {
  publicFormEnabled: boolean;
  welcomeMessage: string;
  schoolSlug?: string | null;
};

export type GuestHost = { id: string; name: string; nip: string | null };

export type PublicGuestbookInfo = {
  school: { name: string; slug: string; logoUrl: string | null; primaryColor: string | null };
  welcomeMessage: string;
};
