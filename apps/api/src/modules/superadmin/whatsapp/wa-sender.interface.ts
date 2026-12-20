import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../../config/env.js';

export interface WaSendResult {
  providerMessageId: string;
}

export interface WaConnectionStatus {
  ok: boolean;
  detail: string;
}

export interface WaSenderPort {
  send(phone: string, message: string): Promise<WaSendResult>;
  checkConnection(): Promise<WaConnectionStatus>;
}

/**
 * Normalizes Indonesian mobile numbers (08xxx, +628xxx, 6208xxx, 8xxx) into 628xxx format.
 */
export function normalizeIndoPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('620')) return `62${digits.slice(3)}`;
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

interface FonnteApiResponse {
  status?: boolean;
  id?: string | string[];
  detail?: string;
  reason?: string;
  device?: string;
  name?: string;
  device_status?: string;
}

async function parseJsonSafe(res: Response): Promise<FonnteApiResponse> {
  try {
    const body: unknown = await res.json();
    return body && typeof body === 'object' ? body : {};
  } catch {
    return {};
  }
}

@Injectable()
export class FonnteWaSender implements WaSenderPort {
  private tokenOverride?: string;

  static withToken(token: string): FonnteWaSender {
    const instance = new FonnteWaSender();
    instance.tokenOverride = token;
    return instance;
  }

  private getToken(): string {
    return (this.tokenOverride ?? env.FONNTE_TOKEN).trim();
  }

  async send(phone: string, message: string): Promise<WaSendResult> {
    const token = this.getToken();
    if (!token) throw new Error('FONNTE_TOKEN belum dikonfigurasi');

    const target = normalizeIndoPhone(phone);
    if (!target) throw new Error('Nomor tujuan WhatsApp tidak valid');

    const res = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ target, message, countryCode: '62' }),
      signal: AbortSignal.timeout(15_000),
    });

    const data = await parseJsonSafe(res);
    if (!res.ok || data.status === false) {
      throw new Error(
        data.reason || data.detail || `Fonnte menolak permintaan (HTTP ${res.status})`,
      );
    }

    const rawId = Array.isArray(data.id) ? data.id[0] : data.id;
    const providerMessageId =
      rawId && String(rawId).trim() ? String(rawId).trim() : `fonnte-${Date.now()}`;
    return { providerMessageId };
  }

  async checkConnection(): Promise<WaConnectionStatus> {
    const token = this.getToken();
    if (!token) {
      return { ok: false, detail: 'FONNTE_TOKEN belum diatur di environment server' };
    }

    try {
      const res = await fetch('https://api.fonnte.com/device', {
        method: 'POST',
        headers: { Authorization: token },
        signal: AbortSignal.timeout(10_000),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || data.status === false) {
        return { ok: false, detail: data.reason || data.detail || `HTTP ${res.status}` };
      }
      const deviceStatus = String(data.device_status ?? '').toLowerCase();
      const label = data.device || data.name || 'perangkat';
      if (deviceStatus === 'disconnect' || deviceStatus === 'disconnected') {
        return { ok: false, detail: `Perangkat Fonnte terputus (${label})` };
      }
      return { ok: true, detail: `Terhubung ke Fonnte (${label})` };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return { ok: false, detail: `Gagal menghubungi api.fonnte.com: ${msg}` };
    }
  }
}

@Injectable()
export class LogWaSender implements WaSenderPort {
  private readonly logger = new Logger(LogWaSender.name);

  send(phone: string, message: string): Promise<WaSendResult> {
    const target = normalizeIndoPhone(phone);
    const preview = message.replace(/\s+/g, ' ').slice(0, 160);
    this.logger.log(`[WA-LOG] -> ${target || phone}: ${preview}`);
    return Promise.resolve({ providerMessageId: `log-${randomUUID()}` });
  }

  checkConnection(): Promise<WaConnectionStatus> {
    return Promise.resolve({
      ok: true,
      detail: 'Mode simulasi (LogWaSender) aktif; pesan dicatat di log server',
    });
  }
}
