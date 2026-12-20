import { BadRequestException, StreamableFile } from '@nestjs/common';
import ExcelJS from 'exceljs';

export const EXCEL_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const MAX_EXCEL_BYTES = 5 * 1024 * 1024;

export interface ExcelColumnSpec {
  header: string;
  key: string;
  width?: number;
  numFmt?: string;
}

export interface ExcelSheetSpec {
  name: string;
  columns: ExcelColumnSpec[];
  rows: Record<string, string | number | boolean | null | undefined>[];
}

export async function buildWorkbookBuffer(sheets: ExcelSheetSpec[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'School ERP';
  wb.created = new Date();

  for (const spec of sheets) {
    const ws = wb.addWorksheet(spec.name, {
      views: [{ state: 'frozen', ySplit: 1 }],
    });
    ws.columns = spec.columns.map((c) => ({
      header: c.header,
      key: c.key,
      width: c.width ?? Math.max(14, c.header.length + 4),
      style: c.numFmt ? { numFmt: c.numFmt } : undefined,
    }));

    const headerRow = ws.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E3A5F' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
    headerRow.height = 24;

    for (const row of spec.rows) {
      const sanitized: Record<string, string | number | boolean | null | undefined> = {};
      for (const col of spec.columns) {
        const val = row[col.key];
        if (typeof val === 'string' && /^[=+\-@]/.test(val)) {
          sanitized[col.key] = `'${val}`;
        } else {
          sanitized[col.key] = val ?? '';
        }
      }
      ws.addRow(sanitized);
    }

    ws.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      row.alignment = { vertical: 'middle', wrapText: false };
    });
  }

  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out);
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, '0');
    const d = String(value.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (typeof value === 'object') {
    if ('text' in value && typeof value.text === 'string') return value.text.trim();
    if ('richText' in value && Array.isArray(value.richText)) {
      return value.richText
        .map((r) => r.text)
        .join('')
        .trim();
    }
    if ('result' in value && value.result !== undefined) {
      return cellToString(value.result);
    }
  }
  return '';
}

export interface ParsedExcelRow {
  rowNumber: number;
  values: Record<string, string>;
}

async function loadWorkbook(buffer: Buffer): Promise<ExcelJS.Workbook> {
  if (!buffer || buffer.length === 0) {
    throw new BadRequestException('File Excel kosong');
  }
  if (buffer.length > MAX_EXCEL_BYTES) {
    throw new BadRequestException('Ukuran file maksimal 5 MB');
  }
  const wb = new ExcelJS.Workbook();
  try {
    const ab = new ArrayBuffer(buffer.byteLength);
    new Uint8Array(ab).set(buffer);
    await wb.xlsx.load(ab);
  } catch {
    throw new BadRequestException('File bukan format Excel (.xlsx) yang valid');
  }
  return wb;
}

function sheetRows(ws: ExcelJS.Worksheet, maxRows: number) {
  const colMap = new Map<number, string>();
  const headers: string[] = [];
  ws.getRow(1).eachCell((cell, colNumber) => {
    const raw = cellToString(cell.value)
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '');
    if (raw) {
      colMap.set(colNumber, raw);
      headers.push(raw);
    }
  });
  const rows: ParsedExcelRow[] = [];
  for (let r = 2; r <= ws.rowCount; r += 1) {
    const row = ws.getRow(r);
    const values: Record<string, string> = {};
    let hasAny = false;
    for (const [colNumber, key] of colMap.entries()) {
      const str = cellToString(row.getCell(colNumber).value);
      values[key] = str;
      if (str !== '') hasAny = true;
    }
    if (!hasAny) continue;
    rows.push({ rowNumber: r, values });
    if (rows.length > maxRows) {
      throw new BadRequestException(
        `Jumlah baris melebihi batas maksimal ${maxRows} baris per import`,
      );
    }
  }
  return { headers, rows };
}

export async function readFirstSheetRows(
  buffer: Buffer,
  maxRows = 2000,
): Promise<{ headers: string[]; rows: ParsedExcelRow[] }> {
  const ws = (await loadWorkbook(buffer)).worksheets[0];
  if (!ws) {
    throw new BadRequestException('Workbook Excel tidak memiliki sheet');
  }
  const parsed = sheetRows(ws, maxRows);
  if (parsed.headers.length === 0) {
    throw new BadRequestException('Baris header (baris 1) pada file Excel kosong');
  }
  return parsed;
}

export async function readAllSheets(
  buffer: Buffer,
  maxRows = 2000,
): Promise<{ name: string; rows: ParsedExcelRow[] }[]> {
  const wb = await loadWorkbook(buffer);
  return wb.worksheets.map((ws) => ({ name: ws.name, rows: sheetRows(ws, maxRows).rows }));
}

export interface UploadedExcelFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

export function validateUploadedExcel(file: UploadedExcelFile | undefined): Buffer {
  if (!file) {
    throw new BadRequestException('File Excel (.xlsx) wajib diunggah');
  }
  if (!file.originalname.toLowerCase().endsWith('.xlsx')) {
    throw new BadRequestException('Hanya file berekstensi .xlsx yang didukung');
  }
  if (file.size > MAX_EXCEL_BYTES) {
    throw new BadRequestException('Ukuran file maksimal 5 MB');
  }
  return file.buffer;
}

export function excelStream(buffer: Buffer, filename: string): StreamableFile {
  return new StreamableFile(buffer, {
    type: EXCEL_MIME,
    disposition: `attachment; filename="${filename}"`,
  });
}
