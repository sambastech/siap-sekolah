import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { studentScopeWhere } from '../../../common/scope/student-scope.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { FinanceConfigService } from '../settings/finance-config.js';
import { dec, maxDec, round2, ZERO } from '../shared/money.js';
import type {
  DecideApprovalDto,
  ListApprovalsQueryDto,
  VoidPaymentDto,
} from './dto/payment.dto.js';
import {
  PaymentRow,
  paymentInclude,
  toPaymentView,
  VoidPaymentResult,
  ApprovalRequestView,
  approvalInclude,
  toApprovalView,
  type LockedInvoiceRow,
} from './payment-views.js';

@Injectable()
export class PaymentVoidService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly configService: FinanceConfigService,
  ) {}

  private async executePaymentVoid(
    tx: Prisma.TransactionClient,
    access: Access,
    paymentId: string,
    reason: string,
  ): Promise<PaymentRow> {
    const lockedPayments = await tx.$queryRaw<{ id: string; status: string }[]>`
      SELECT id::text, status::text FROM payments
      WHERE id = ${paymentId}::uuid AND school_id = ${access.schoolId}::uuid
      FOR UPDATE
    `;
    if (lockedPayments.length === 0) throw new NotFoundException('Pembayaran tidak ditemukan');
    if (lockedPayments[0].status === 'VOID') {
      throw new BadRequestException('Pembayaran sudah dibatalkan');
    }

    const payment = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      include: paymentInclude,
    });
    const before = toPaymentView(payment);

    const invoiceIds = payment.allocations.map((a) => a.invoiceId).sort();
    if (invoiceIds.length > 0) {
      const lockedInvoices = await tx.$queryRaw<LockedInvoiceRow[]>`
        SELECT id::text, student_id::text, total::text, paid_amount::text, status::text, due_date
        FROM invoices
        WHERE id = ANY(${invoiceIds}::uuid[]) AND school_id = ${access.schoolId}::uuid
        ORDER BY id ASC
        FOR UPDATE
      `;
      const invById = new Map(lockedInvoices.map((r) => [r.id, r]));

      for (const alloc of payment.allocations) {
        const inv = invById.get(alloc.invoiceId);
        if (!inv) continue;
        const nextPaid = round2(maxDec(ZERO, dec(inv.paid_amount).sub(dec(alloc.amount))));
        const nextStatus =
          inv.status === 'VOID'
            ? 'VOID'
            : nextPaid.lessThanOrEqualTo(ZERO)
              ? 'UNPAID'
              : nextPaid.greaterThanOrEqualTo(dec(inv.total))
                ? 'PAID'
                : 'PARTIAL';
        await tx.invoice.update({
          where: { id: inv.id },
          data: { paidAmount: nextPaid, status: nextStatus },
        });
      }
    }

    const updated = await tx.payment.update({
      where: { id: paymentId },
      data: {
        status: 'VOID',
        voidReason: reason,
        voidedAt: new Date(),
      },
      include: paymentInclude,
    });

    await this.audit.logAccess(tx, access, {
      action: 'finance.payment.void',
      entity: 'payment',
      entityId: updated.id,
      before,
      after: toPaymentView(updated),
    });

    return updated;
  }

  async requestOrVoid(
    access: Access,
    paymentId: string,
    dto: VoidPaymentDto,
  ): Promise<VoidPaymentResult> {
    const config = await this.configService.getForSchool(access.schoolId);

    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id::text FROM payments
        WHERE id = ${paymentId}::uuid AND school_id = ${access.schoolId}::uuid
        FOR UPDATE
      `;
      if (locked.length === 0) throw new NotFoundException('Pembayaran tidak ditemukan');

      const payment = await tx.payment.findFirst({
        where: { id: paymentId, schoolId: access.schoolId },
        include: paymentInclude,
      });
      if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');
      if (payment.status === 'VOID') {
        throw new BadRequestException('Pembayaran sudah dibatalkan');
      }

      if (config.voidRequiresApproval) {
        const existingPending = await tx.approvalRequest.findFirst({
          where: {
            schoolId: access.schoolId,
            type: 'PAYMENT_VOID',
            entityId: paymentId,
            status: 'PENDING',
          },
          select: { id: true },
        });
        if (existingPending) {
          throw new ConflictException({
            code: 'APPROVAL_ALREADY_PENDING',
            message: 'Permintaan pembatalan untuk pembayaran ini sudah menunggu persetujuan',
          });
        }

        const req = await tx.approvalRequest.create({
          data: {
            schoolId: access.schoolId,
            type: 'PAYMENT_VOID',
            entityId: paymentId,
            requestedById: access.userId,
            status: 'PENDING',
            reason: dto.reason,
          },
        });

        await this.audit.logAccess(tx, access, {
          action: 'finance.payment.void_request',
          entity: 'approval_request',
          entityId: req.id,
          after: { paymentId, reason: dto.reason },
        });

        return {
          outcome: 'PENDING_APPROVAL',
          approvalId: req.id,
          payment: toPaymentView(payment),
        };
      }

      const voided = await this.executePaymentVoid(tx, access, paymentId, dto.reason);
      return { outcome: 'VOIDED', payment: toPaymentView(voided) };
    });
  }

  async listApprovals(
    access: Access,
    q: ListApprovalsQueryDto,
  ): Promise<Paginated<ApprovalRequestView>> {
    const scoped = !access.scopeFor('finance.payment.read').all;
    const scopedPaymentIds = scoped
      ? (
          await this.prisma.payment.findMany({
            where: {
              schoolId: access.schoolId,
              student: studentScopeWhere(access, 'finance.payment.read'),
            },
            select: { id: true },
          })
        ).map((p) => p.id)
      : null;
    const where: Prisma.ApprovalRequestWhereInput = {
      schoolId: access.schoolId,
      ...(q.status ? { status: q.status } : {}),
      ...(scopedPaymentIds ? { entityId: { in: scopedPaymentIds } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.approvalRequest.findMany({
        where,
        include: approvalInclude,
        orderBy: { createdAt: 'desc' },
        ...toPrismaPage(q),
      }),
      this.prisma.approvalRequest.count({ where }),
    ]);
    return paginated(rows.map(toApprovalView), total, q);
  }

  async approve(
    access: Access,
    approvalId: string,
    dto: DecideApprovalDto,
  ): Promise<ApprovalRequestView> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const lockedReq = await tx.$queryRaw<{ id: string }[]>`
        SELECT id::text FROM approval_requests
        WHERE id = ${approvalId}::uuid AND school_id = ${access.schoolId}::uuid
        FOR UPDATE
      `;
      if (lockedReq.length === 0)
        throw new NotFoundException('Permintaan persetujuan tidak ditemukan');

      const req = await tx.approvalRequest.findFirst({
        where: { id: approvalId, schoolId: access.schoolId },
        include: approvalInclude,
      });
      if (!req) throw new NotFoundException('Permintaan persetujuan tidak ditemukan');
      if (req.status !== 'PENDING') {
        throw new BadRequestException('Permintaan persetujuan sudah diproses');
      }
      const config = await this.configService.getForSchool(access.schoolId);
      if (!config.allowSelfVoidApproval && req.requestedById === access.userId) {
        throw new ForbiddenException({
          code: 'SELF_APPROVAL_FORBIDDEN',
          message: 'Pengaju pembatalan tidak boleh menyetujui permintaannya sendiri',
        });
      }

      if (req.type === 'PAYMENT_VOID') {
        await this.executePaymentVoid(tx, access, req.entityId, req.reason);
      }

      const decided = await tx.approvalRequest.update({
        where: { id: req.id },
        data: {
          status: 'APPROVED',
          approvedById: access.userId,
          decisionNote: dto.note ?? null,
          decidedAt: new Date(),
        },
        include: approvalInclude,
      });

      await this.audit.logAccess(tx, access, {
        action: 'finance.approval.approve',
        entity: 'approval_request',
        entityId: decided.id,
        before: toApprovalView(req),
        after: toApprovalView(decided),
      });

      return decided;
    });

    return toApprovalView(updated);
  }

  async reject(
    access: Access,
    approvalId: string,
    dto: DecideApprovalDto,
  ): Promise<ApprovalRequestView> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const lockedReq = await tx.$queryRaw<{ id: string }[]>`
        SELECT id::text FROM approval_requests
        WHERE id = ${approvalId}::uuid AND school_id = ${access.schoolId}::uuid
        FOR UPDATE
      `;
      if (lockedReq.length === 0)
        throw new NotFoundException('Permintaan persetujuan tidak ditemukan');

      const req = await tx.approvalRequest.findFirst({
        where: { id: approvalId, schoolId: access.schoolId },
        include: approvalInclude,
      });
      if (!req) throw new NotFoundException('Permintaan persetujuan tidak ditemukan');
      if (req.status !== 'PENDING') {
        throw new BadRequestException('Permintaan persetujuan sudah diproses');
      }

      const decided = await tx.approvalRequest.update({
        where: { id: req.id },
        data: {
          status: 'REJECTED',
          approvedById: access.userId,
          decisionNote: dto.note ?? null,
          decidedAt: new Date(),
        },
        include: approvalInclude,
      });

      await this.audit.logAccess(tx, access, {
        action: 'finance.approval.reject',
        entity: 'approval_request',
        entityId: decided.id,
        before: toApprovalView(req),
        after: toApprovalView(decided),
      });

      return decided;
    });

    return toApprovalView(updated);
  }
}
