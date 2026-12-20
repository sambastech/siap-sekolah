import 'reflect-metadata';
import { type INestApplication, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { ensureGeoIpDatabase } from './common/geoip/geoip-download.js';
import { refreshGeoIp } from './common/geoip/geoip.js';
import { env } from './config/env.js';
import { AuditService } from './modules/audit/logs/audit.service.js';
import { PrismaService } from './prisma/prisma.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;

async function bootstrap(): Promise<INestApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  app.useBodyParser('json', { limit: '2mb' });
  configureApp(app);

  if (env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder().setTitle('SIAP Sekolah API').setVersion('1.0.0').build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
  }

  await app.listen(env.API_PORT, '0.0.0.0');
  new Logger('Bootstrap').log(`API listening on http://localhost:${env.API_PORT}/api`);
  return app;
}

async function keepGeoIpFresh(): Promise<void> {
  const logger = new Logger('GeoIp');
  if (env.GEOIP_AUTO_UPDATE ?? env.NODE_ENV === 'production') {
    try {
      const url = await ensureGeoIpDatabase();
      if (url) logger.log(`Database lokasi IP diunduh dari ${url}`);
    } catch (error) {
      logger.warn(`Gagal mengunduh database lokasi IP: ${(error as Error).message}`);
    }
  }
  await refreshGeoIp();
}

async function purgeOldAuditLogs(app: INestApplication): Promise<void> {
  const logger = new Logger('AuditRetention');
  try {
    const count = await app.get(AuditService).purgeExpired(app.get(PrismaService));
    if (count > 0) logger.log(`${count} log audit lebih dari 1 tahun dihapus`);
  } catch (error) {
    logger.warn(`Gagal menghapus log audit lama: ${(error as Error).message}`);
  }
}

void bootstrap().then((app) => {
  void keepGeoIpFresh();
  void purgeOldAuditLogs(app);
  setInterval(() => {
    void keepGeoIpFresh();
    void purgeOldAuditLogs(app);
  }, DAY_MS).unref();
});
