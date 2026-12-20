import { Module } from '@nestjs/common';
import { DiscountsController } from './discounts.controller.js';
import { DiscountsService } from './discounts.service.js';
import { FeePricingService } from './fee-pricing.service.js';
import { FeeRulesController } from './fee-rules.controller.js';
import { FeeRulesService } from './fee-rules.service.js';
import { FeeTypesController } from './fee-types.controller.js';
import { FeeTypesService } from './fee-types.service.js';

@Module({
  controllers: [FeeTypesController, FeeRulesController, DiscountsController],
  providers: [FeeTypesService, FeeRulesService, DiscountsService, FeePricingService],
  exports: [FeePricingService],
})
export class FeesModule {}
