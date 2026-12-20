import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Public } from '../../../common/decorators/public.decorator.js';
import { PaginationQueryDto } from '../../../common/pagination/index.js';
import { WaOutboxStatus } from '../../../generated/prisma/client.js';
import { CurrentSuperAdmin, type SuperAdminSessionContext } from '../shared/sa-auth.types.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';
import { WaOutboxService } from './wa-outbox.service.js';

class UpdateWaTemplateDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(4000)
  bodyTemplate?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class ListWaOutboxQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(WaOutboxStatus)
  status?: WaOutboxStatus;

  @IsOptional()
  @IsUUID()
  schoolId?: string;
}

class SendTestWaDto {
  @IsString()
  @MinLength(8)
  @MaxLength(30)
  phone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string;
}

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa/whatsapp')
export class SaWhatsappController {
  constructor(private readonly waOutbox: WaOutboxService) {}

  @Get('templates')
  listTemplates() {
    return this.waOutbox.listTemplates();
  }

  @Put('templates/:key')
  updateTemplate(
    @Param('key') key: string,
    @Body() dto: UpdateWaTemplateDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.waOutbox.updateTemplate(key, dto, sa.superAdminId);
  }

  @Get('outbox')
  listOutbox(@Query() query: ListWaOutboxQueryDto) {
    return this.waOutbox.listOutbox(query);
  }

  @Post('outbox/:id/retry')
  @HttpCode(200)
  retryOutbox(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.waOutbox.retryOutbox(id, sa.superAdminId);
  }

  @Post('flush')
  @HttpCode(200)
  flushOutbox() {
    return this.waOutbox.flushPending();
  }

  @Post('test')
  @HttpCode(200)
  sendTest(@Body() dto: SendTestWaDto, @CurrentSuperAdmin() sa: SuperAdminSessionContext) {
    return this.waOutbox.sendTestMessage(dto.phone, dto.message, sa.superAdminId);
  }

  @Post('check-connection')
  @HttpCode(200)
  checkConnection() {
    return this.waOutbox.checkConnection();
  }
}
