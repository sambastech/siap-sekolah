import { BadRequestException, HttpException, Injectable } from '@nestjs/common';
import { cell, parseIntCell, type ExcelImportResult } from '../../../common/excel/excel-import.js';
import { buildWorkbookBuffer, readAllSheets } from '../../../common/excel/excel.util.js';
import type { CbtQuestionType, Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { normalizeQuestion } from './cbt-question-types.js';

const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f'];

type Values = Record<string, string>;
type Built = { content: Record<string, unknown>; answerKey: Record<string, unknown> };

interface SheetDef {
  type: CbtQuestionType;
  name: string;
  aliases: string[];
  pointsLabel: string;
  columns: { header: string; width?: number }[];
  sample: Record<string, string | number>;
  build: (v: Values) => Built;
}

interface ImportRow {
  no: number;
  type: CbtQuestionType;
  prompt: string;
  points: number;
  content: Prisma.InputJsonObject;
  answerKey: Prisma.InputJsonObject;
}

function series(v: Values, prefix: string, max: number): string[] {
  const out: string[] = [];
  for (let i = 1; i <= max; i++) out.push(cell(v, `${prefix}_${i}`));
  const last = out.reduce((acc, o, i) => (o ? i : acc), -1);
  const list = out.slice(0, last + 1);
  if (list.some((o) => !o)) throw new BadRequestException(`Kolom ${prefix} tidak boleh dilompati`);
  return list;
}

function letterOptions(v: Values, count: number): string[] {
  const raw = LETTERS.slice(0, count).map((l) => cell(v, `pilihan_${l}`, l));
  const last = raw.reduce((acc, o, i) => (o ? i : acc), -1);
  const list = raw.slice(0, last + 1);
  if (list.some((o) => !o)) {
    throw new BadRequestException('Pilihan tidak boleh dilompati (isi berurutan dari A)');
  }
  return list;
}

function letterIndex(raw: string): number {
  const i = LETTERS.indexOf(raw.trim().toLowerCase());
  if (i < 0) throw new BadRequestException(`Kunci "${raw}" harus huruf A–F`);
  return i;
}

const splitList = (raw: string, sep: RegExp) =>
  raw
    .split(sep)
    .map((s) => s.trim())
    .filter(Boolean);

const range = (prefix: string, n: number, width = 18) =>
  Array.from({ length: n }, (_, i) => ({ header: `${prefix}_${i + 1}`, width }));

const SHEETS: SheetDef[] = [
  {
    type: 'SINGLE',
    name: 'PG',
    aliases: ['pg', 'pilihanganda', 'soal'],
    pointsLabel: 'poin',
    columns: [
      ...['a', 'b', 'c', 'd', 'e'].map((l) => ({ header: `pilihan_${l}`, width: 18 })),
      { header: 'kunci' },
    ],
    sample: {
      pertanyaan: 'Hasil dari 12 x 12 adalah ...',
      pilihan_a: '124',
      pilihan_b: '144',
      pilihan_c: '154',
      pilihan_d: '164',
      kunci: 'B',
    },
    build: (v) => {
      const options = letterOptions(v, 5);
      return { content: { options }, answerKey: { correct: letterIndex(cell(v, 'kunci')) } };
    },
  },
  {
    type: 'MULTIPLE',
    name: 'PG Kompleks',
    aliases: ['pgkompleks', 'mcma'],
    pointsLabel: 'poin',
    columns: [...LETTERS.map((l) => ({ header: `pilihan_${l}`, width: 16 })), { header: 'kunci' }],
    sample: {
      pertanyaan: 'Manakah yang termasuk bilangan prima?',
      pilihan_a: '2',
      pilihan_b: '4',
      pilihan_c: '5',
      pilihan_d: '9',
      kunci: 'A,C',
    },
    build: (v) => ({
      content: { options: letterOptions(v, 6) },
      answerKey: { correct: splitList(cell(v, 'kunci'), /[,;\s]+/).map(letterIndex) },
    }),
  },
  {
    type: 'TRUE_FALSE',
    name: 'Benar-Salah',
    aliases: ['benarsalah', 'bs', 'pgkategori'],
    pointsLabel: 'poin',
    columns: [...range('pernyataan', 5, 28), { header: 'kunci', width: 14 }],
    sample: {
      pertanyaan: 'Tentukan benar atau salah pernyataan berikut.',
      pernyataan_1: 'Matahari terbit dari timur',
      pernyataan_2: 'Air membeku pada 100 °C',
      pernyataan_3: 'Bumi berbentuk bulat',
      kunci: 'B,S,B',
    },
    build: (v) => {
      const statements = series(v, 'pernyataan', 10);
      const truth = splitList(cell(v, 'kunci'), /[,;\s]+/).map((k) => {
        const u = k.toUpperCase();
        if (['B', 'BENAR', 'T', 'TRUE'].includes(u)) return true;
        if (['S', 'SALAH', 'F', 'FALSE'].includes(u)) return false;
        throw new BadRequestException('Kunci benar/salah diisi B atau S, dipisah koma');
      });
      return { content: { statements }, answerKey: { truth } };
    },
  },
  {
    type: 'MATCHING',
    name: 'Menjodohkan',
    aliases: ['menjodohkan', 'jodoh'],
    pointsLabel: 'poin',
    columns: [...range('kiri', 4), ...range('kanan', 4), ...range('pengecoh', 2)],
    sample: {
      pertanyaan: 'Jodohkan provinsi dengan ibu kotanya.',
      kiri_1: 'Jawa Barat',
      kiri_2: 'Jawa Timur',
      kiri_3: 'Bali',
      kanan_1: 'Bandung',
      kanan_2: 'Surabaya',
      kanan_3: 'Denpasar',
      pengecoh_1: 'Semarang',
    },
    build: (v) => {
      const premises = series(v, 'kiri', 10);
      const right = series(v, 'kanan', 10);
      if (right.length !== premises.length) {
        throw new BadRequestException('Jumlah kolom kiri dan kanan harus sama');
      }
      const responses = [...right, ...series(v, 'pengecoh', 8)];
      return {
        content: { premises, responses },
        answerKey: { pairs: premises.map((_, i) => i) },
      };
    },
  },
  {
    type: 'SHORT',
    name: 'Isian',
    aliases: ['isian', 'isiansingkat'],
    pointsLabel: 'poin',
    columns: [{ header: 'jawaban', width: 30 }],
    sample: { pertanyaan: 'Ibu kota Indonesia adalah ...', jawaban: 'Jakarta | DKI Jakarta' },
    build: (v) => ({ content: {}, answerKey: { accepted: splitList(cell(v, 'jawaban'), /\|/) } }),
  },
  {
    type: 'ESSAY',
    name: 'Uraian',
    aliases: ['uraian', 'esai', 'essay'],
    pointsLabel: 'skor_maks',
    columns: [{ header: 'pedoman', width: 40 }],
    sample: {
      pertanyaan: 'Jelaskan proses fotosintesis.',
      pedoman: 'Menyebut cahaya matahari, klorofil, CO2, dan hasil glukosa',
    },
    build: (v) => ({ content: {}, answerKey: { rubric: cell(v, 'pedoman') } }),
  },
];

const sheetKey = (name: string) => name.toLowerCase().replace(/[^a-z]/g, '');

@Injectable()
export class CbtQuestionsImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  template(): Promise<Buffer> {
    return buildWorkbookBuffer(
      SHEETS.map((s, i) => ({
        name: s.name,
        columns: [
          { header: 'no', key: 'no', width: 6 },
          { header: 'pertanyaan', key: 'pertanyaan', width: 44 },
          ...s.columns.map((c) => ({ header: c.header, key: c.header, width: c.width })),
          { header: s.pointsLabel, key: s.pointsLabel, width: 10 },
        ],
        rows: [{ no: i + 1, ...s.sample, [s.pointsLabel]: s.type === 'ESSAY' ? 10 : 1 }],
      })),
    );
  }

  async import(
    access: Access,
    rawSubject: string | undefined,
    buffer: Buffer,
    dryRun: boolean,
  ): Promise<ExcelImportResult> {
    const subject = (rawSubject ?? '').trim();
    if (!subject) throw new BadRequestException('Pilih mapel tujuan impor');
    if (subject.length > 100) throw new BadRequestException('Mapel maksimal 100 karakter');
    const sheets = await readAllSheets(buffer, 1000);
    const known = sheets.flatMap((sh) => {
      const def = SHEETS.find((d) => d.aliases.includes(sheetKey(sh.name)));
      return def ? [{ def, sheet: sh }] : [];
    });
    if (!known.length) {
      throw new BadRequestException(
        'Tidak ada sheet yang dikenali. Pakai template: PG, PG Kompleks, Benar-Salah, Menjodohkan, Isian, Uraian',
      );
    }
    const errors: { row: number; message: string }[] = [];
    const valid: ImportRow[] = [];
    const usedNo = new Map<number, string>();
    let totalRows = 0;
    for (const { def, sheet } of known) {
      for (const r of sheet.rows) {
        totalRows += 1;
        const rawNo = cell(r.values, 'no', 'nomor');
        const label = `${def.name} no ${rawNo || '?'}`;
        const fail = (message: string) =>
          errors.push({ row: r.rowNumber, message: `${label}: ${message}` });
        const no = parseIntCell(rawNo, 1, 9999);
        if (no === null) {
          fail('Kolom no wajib angka 1–9999');
          continue;
        }
        if (usedNo.has(no)) {
          fail(`Nomor ${no} sudah dipakai di sheet ${usedNo.get(no)}`);
          continue;
        }
        const prompt = cell(r.values, 'pertanyaan', 'soal');
        if (!prompt || prompt.length > 4000) {
          fail(prompt ? 'Pertanyaan maksimal 4000 karakter' : 'Pertanyaan wajib diisi');
          continue;
        }
        const rawPoints = cell(r.values, def.pointsLabel, 'poin');
        const points = rawPoints ? parseIntCell(rawPoints, 1, 100) : def.type === 'ESSAY' ? 10 : 1;
        if (points === null) {
          fail(`${def.pointsLabel} harus angka 1–100`);
          continue;
        }
        try {
          const built = def.build(r.values);
          const { content, answerKey } = normalizeQuestion(
            def.type,
            built.content,
            built.answerKey,
          );
          usedNo.set(no, def.name);
          valid.push({ no, type: def.type, prompt, points, content, answerKey });
        } catch (e) {
          if (!(e instanceof HttpException)) throw e;
          fail(e.message);
        }
      }
    }
    const result = { dryRun, totalRows, validCount: valid.length, importedCount: 0, errors };
    if (dryRun || !valid.length) return result;
    valid.sort((a, b) => a.no - b.no);
    const base = Date.now();
    await this.prisma.$transaction(
      async (tx) => {
        await tx.cbtQuestion.createMany({
          data: valid.map((r, i) => ({
            subject,
            type: r.type,
            prompt: r.prompt,
            points: r.points,
            content: r.content,
            answerKey: r.answerKey,
            isActive: true,
            schoolId: access.schoolId,
            createdById: access.userId,
            createdAt: new Date(base - i),
          })),
        });
        await this.audit.logAccess(tx, access, {
          action: 'cbt.question.import',
          entity: 'cbt_question',
          entityId: access.schoolId,
          after: { subject, importedCount: valid.length },
        });
      },
      { timeout: 60_000 },
    );
    return { ...result, importedCount: valid.length };
  }
}
