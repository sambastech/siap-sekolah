import { Module } from '@nestjs/common';
import { BlogAnalyticsStore } from './blog-analytics.store.js';

@Module({
  providers: [BlogAnalyticsStore],
  exports: [BlogAnalyticsStore],
})
export class BlogSharedModule {}
