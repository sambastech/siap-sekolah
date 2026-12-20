import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';

export type NotificationClient = Pick<PrismaService, 'notification'> | Prisma.TransactionClient;

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  schoolId: string;
  schoolName: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationList {
  unreadCount: number;
  items: NotificationItem[];
}

const LIST_LIMIT = 20;

const select = {
  id: true,
  type: true,
  title: true,
  body: true,
  link: true,
  schoolId: true,
  readAt: true,
  createdAt: true,
  school: { select: { name: true } },
} as const;

type Row = Prisma.NotificationGetPayload<{ select: typeof select }>;

const toItem = (n: Row): NotificationItem => ({
  id: n.id,
  type: n.type,
  title: n.title,
  body: n.body,
  link: n.link,
  schoolId: n.schoolId,
  schoolName: n.school.name,
  read: n.readAt !== null,
  createdAt: n.createdAt.toISOString(),
});

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  notifyPlatform(
    client: NotificationClient,
    data: { schoolId: string; type: string; title: string; body: string; link?: string },
  ) {
    return client.notification.create({ data: { ...data, audience: 'PLATFORM' } });
  }

  notifySchool(
    client: NotificationClient,
    data: {
      schoolId: string;
      type: string;
      title: string;
      body: string;
      link?: string;
      permission?: string;
    },
  ) {
    return client.notification.create({ data: { ...data, audience: 'SCHOOL' } });
  }

  private schoolWhere(access: Access): Prisma.NotificationWhereInput {
    return {
      schoolId: access.schoolId,
      audience: 'SCHOOL',
      OR: [{ permission: null }, { permission: { in: [...access.permissions] } }],
    };
  }

  private async list(where: Prisma.NotificationWhereInput): Promise<NotificationList> {
    const [unreadCount, rows] = await Promise.all([
      this.prisma.notification.count({ where: { ...where, readAt: null } }),
      this.prisma.notification.findMany({
        where,
        select,
        orderBy: { createdAt: 'desc' },
        take: LIST_LIMIT,
      }),
    ]);
    return { unreadCount, items: rows.map(toItem) };
  }

  async listForPlatform(): Promise<NotificationList> {
    const schools = await this.prisma.school.findMany({ select: { id: true } });
    let unreadCount = 0;
    const allRows: Row[] = [];
    for (const s of schools) {
      const [u, rows] = await this.prisma.forSchool(s.id, async (tx) =>
        Promise.all([
          tx.notification.count({ where: { schoolId: s.id, audience: 'PLATFORM', readAt: null } }),
          tx.notification.findMany({
            where: { schoolId: s.id, audience: 'PLATFORM' },
            select,
            orderBy: { createdAt: 'desc' },
            take: LIST_LIMIT,
          }),
        ]),
      );
      unreadCount += u;
      allRows.push(...rows);
    }
    allRows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return { unreadCount, items: allRows.slice(0, LIST_LIMIT).map(toItem) };
  }

  listForSchool(access: Access): Promise<NotificationList> {
    return this.list(this.schoolWhere(access));
  }

  async markPlatformRead(ids?: string[]): Promise<void> {
    const schools = await this.prisma.school.findMany({ select: { id: true } });
    const now = new Date();
    for (const s of schools) {
      await this.prisma.forSchool(s.id, async (tx) => {
        await tx.notification.updateMany({
          where: {
            schoolId: s.id,
            audience: 'PLATFORM',
            readAt: null,
            ...(ids?.length ? { id: { in: ids } } : {}),
          },
          data: { readAt: now },
        });
      });
    }
  }

  async markSchoolRead(access: Access, ids?: string[]): Promise<void> {
    await this.prisma.notification.updateMany({
      where: {
        ...this.schoolWhere(access),
        readAt: null,
        ...(ids?.length ? { id: { in: ids } } : {}),
      },
      data: { readAt: new Date() },
    });
  }
}
