import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import {
  MAX_PPDB_DOCS_PER_APPLICANT,
  normalizePpdbDocType,
  parseStoredDocuments,
  readPpdbDocumentBuffer,
  savePpdbDocument,
  toDocumentView,
  type PublicPpdbDocumentView,
  type UploadedPpdbFile,
} from '../shared/ppdb-documents.util.js';

@Injectable()
export class PpdbDocumentsService {
  constructor(private readonly prisma: PrismaService) {}

  async uploadAdminDocument(
    access: Access,
    applicantId: string,
    rawDocType: string | undefined,
    file: UploadedPpdbFile | undefined,
  ): Promise<PublicPpdbDocumentView> {
    const applicant = await this.prisma.ppdbApplicant.findFirst({
      where: { id: applicantId, schoolId: access.schoolId },
      select: { id: true, documents: true },
    });
    if (!applicant) throw new NotFoundException('Pendaftar tidak ditemukan');
    return this.attachDocument(
      access.schoolId,
      applicant.id,
      applicant.documents,
      rawDocType,
      file,
    );
  }

  async downloadAdminDocument(
    access: Access,
    applicantId: string,
    docId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; originalName: string }> {
    const applicant = await this.prisma.ppdbApplicant.findFirst({
      where: { id: applicantId, schoolId: access.schoolId },
      select: { id: true, documents: true },
    });
    if (!applicant) throw new NotFoundException('Pendaftar tidak ditemukan');
    return this.readApplicantDocument(access.schoolId, applicant.id, applicant.documents, docId);
  }

  async attachDocument(
    schoolId: string,
    applicantId: string,
    rawDocuments: unknown,
    rawDocType: string | undefined,
    file: UploadedPpdbFile | undefined,
  ): Promise<PublicPpdbDocumentView> {
    const docType = normalizePpdbDocType(rawDocType);
    const existing = parseStoredDocuments(rawDocuments);
    if (existing.length >= MAX_PPDB_DOCS_PER_APPLICANT) {
      throw new BadRequestException(`Maksimal ${MAX_PPDB_DOCS_PER_APPLICANT} berkas per pendaftar`);
    }
    const saved = await savePpdbDocument(schoolId, applicantId, docType, file);
    const nextDocs = [...existing, saved];
    await this.prisma.ppdbApplicant.update({
      where: { id: applicantId },
      data: { documents: nextDocs as unknown as Prisma.InputJsonValue },
    });
    return toDocumentView(saved);
  }

  async readApplicantDocument(
    schoolId: string,
    applicantId: string,
    rawDocuments: unknown,
    docId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; originalName: string }> {
    const doc = parseStoredDocuments(rawDocuments).find((d) => d.id === docId);
    if (!doc) throw new NotFoundException('Berkas tidak ditemukan');
    const buffer = await readPpdbDocumentBuffer(schoolId, applicantId, doc.storedName);
    return { buffer, mimeType: doc.mimeType, originalName: doc.originalName };
  }
}
