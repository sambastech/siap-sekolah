import { Body, Controller, Get, Post, NotFoundException, Query } from '@nestjs/common';
import { CurrentAccess } from '../src/common/decorators/current-access.decorator.js';
import { RequireModule } from '../src/common/decorators/require-module.decorator.js';
import { RequirePermission } from '../src/common/decorators/require-permission.decorator.js';
import {
  PaginationQueryDto,
  paginated,
  toPrismaPage,
  type Paginated,
} from '../src/common/pagination/pagination.js';
import { UuidParam } from '../src/common/pipes/uuid-param.pipe.js';
import type { Access } from '../src/modules/access/permissions/access.js';
import { AuditService } from '../src/modules/audit/logs/audit.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

@Controller('test-probe')
export class AccessProbeController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @RequireModule('finance')
  @RequirePermission('finance.invoice.read')
  @Get('finance')
  finance(): { ok: true } {
    return { ok: true };
  }

  @Get('no-decorators')
  noDecorators(): { ok: true } {
    return { ok: true };
  }

  @RequireModule('core')
  @RequirePermission('finance.invoice.read')
  @Get('mismatch')
  mismatch(): { ok: true } {
    return { ok: true };
  }

  @RequireModule('core')
  @RequirePermission('core.student.read')
  @Get('roles')
  async roles(
    @Query() q: PaginationQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<{ id: string; name: string }>> {
    const where = { schoolId: access.schoolId };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.role.findMany({
        where,
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
        ...toPrismaPage(q),
      }),
      this.prisma.role.count({ where }),
    ]);
    return paginated(rows, total, q);
  }

  @RequireModule('core')
  @RequirePermission('core.student.read')
  @Get('roles/:id')
  async role(
    @UuidParam() id: string,
    @CurrentAccess() access: Access,
  ): Promise<{ id: string; name: string }> {
    const role = await this.prisma.role.findFirst({
      where: { id, schoolId: access.schoolId },
      select: { id: true, name: true },
    });
    if (!role) throw new NotFoundException('Data tidak ditemukan');
    return role;
  }

  @RequireModule('core')
  @RequirePermission('core.student.read')
  @Post('roles')
  async createRole(
    @Body() body: { name: string },
    @CurrentAccess() access: Access,
  ): Promise<{ id: string }> {
    return this.prisma.role.create({
      data: { schoolId: access.schoolId, name: body.name },
      select: { id: true },
    });
  }

  @RequireModule('attendance')
  @RequirePermission('attendance.record.read')
  @Get('attendance/scope')
  attendanceScope(@CurrentAccess() access: Access): { all: boolean; classroomIds: string[] } {
    const scope = access.scopeFor('attendance.record.read');
    return { all: scope.all, classroomIds: [...scope.classroomIds].sort() };
  }

  @RequireModule('attendance')
  @RequirePermission('attendance.record.read')
  @Get('attendance/classrooms/:id')
  async attendanceClassroomRead(
    @UuidParam() id: string,
    @CurrentAccess() access: Access,
  ): Promise<{ id: string }> {
    return this.classroomInScope(id, access, 'attendance.record.read');
  }

  @RequireModule('attendance')
  @RequirePermission('attendance.record.write')
  @Post('attendance/classrooms/:id')
  async attendanceClassroomWrite(
    @UuidParam() id: string,
    @CurrentAccess() access: Access,
  ): Promise<{ id: string }> {
    return this.classroomInScope(id, access, 'attendance.record.write');
  }

  private async classroomInScope(
    id: string,
    access: Access,
    code: 'attendance.record.read' | 'attendance.record.write',
  ): Promise<{ id: string }> {
    const classroom = await this.prisma.classroom.findFirst({
      where: { id, schoolId: access.schoolId },
      select: { id: true },
    });
    if (!classroom || !access.canAccessClassroom(code, id)) {
      throw new NotFoundException('Data tidak ditemukan');
    }
    return classroom;
  }

  @RequireModule('core')
  @RequirePermission('core.student.read')
  @Get('boom')
  boom(): never {
    throw new Error('boom');
  }

  @RequireModule('core')
  @RequirePermission('core.student.read')
  @Get('raw-uuid')
  async rawUuid(@Query('id') id: string): Promise<unknown> {
    return this.prisma.$queryRaw`SELECT id FROM roles WHERE id = ${id}::uuid`;
  }

  @RequireModule('core')
  @RequirePermission('core.student.read')
  @Post('audit')
  async auditProbe(@CurrentAccess() access: Access): Promise<{ ok: true }> {
    await this.audit.logAccess(this.prisma, access, {
      action: 'probe.update',
      entity: 'user',
      entityId: access.userId,
      before: { name: 'a', passwordHash: 'SECRET', nested: { token: 'T' } },
      after: { name: 'b' },
    });
    return { ok: true };
  }
}
