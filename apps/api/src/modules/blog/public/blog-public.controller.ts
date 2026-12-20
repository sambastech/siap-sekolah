import { createReadStream } from 'node:fs';
import { Controller, Get, Header, Param, Query, Req, Res, StreamableFile } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Public } from '../../../common/decorators/public.decorator.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import { buildVisitorHash } from '../shared/blog-analytics.store.js';
import { WebsiteMediaService } from '../website/website-media.service.js';
import { BlogPublicSeoService } from './blog-public-seo.service.js';
import { BlogPublicService } from './blog-public.service.js';
import { SiteByHostQueryDto, ListPublicBlogPostsQueryDto } from './dto/blog-public.dto.js';

@Public()
@RateLimit({ limit: 120, ttlSeconds: 60, keyBy: 'ip' })
@Controller('public/blog')
export class BlogPublicController {
  constructor(
    private readonly site: BlogPublicService,
    private readonly seo: BlogPublicSeoService,
    private readonly media: WebsiteMediaService,
  ) {}

  @Get('media/:schoolId/:filename')
  async mediaFile(
    @Param('schoolId') schoolId: string,
    @Param('filename') filename: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const found = await this.media.resolvePublicMedia(schoolId, filename);
    res.setHeader('Content-Type', found.mime);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(createReadStream(found.filePath));
  }

  @Get('seo/sitemap.xml')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=300')
  sitemapXml(@Req() req: Request) {
    return this.seo.buildSitemapXml(req);
  }

  @Get('seo/robots.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=300')
  robotsTxt(@Req() req: Request) {
    return this.seo.buildRobotsTxt(req);
  }

  @Get('seo/llms.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=300')
  llmsTxt(@Req() req: Request) {
    return this.seo.buildLlmsTxt(req);
  }

  @Get('home')
  defaultHome(@Req() req: Request) {
    return this.site.getDefaultPublicHome(buildVisitorHash(req.ip, req.get('user-agent')));
  }

  @Get('site-by-host')
  siteByHost(@Query() q: SiteByHostQueryDto) {
    return this.site.resolveSiteByHost(q.host);
  }

  @Get(':schoolSlug/home')
  home(@Param('schoolSlug') schoolSlug: string, @Req() req: Request) {
    return this.site.getPublicHome(schoolSlug, buildVisitorHash(req.ip, req.get('user-agent')));
  }

  @Get(':schoolSlug/posts')
  list(
    @Param('schoolSlug') schoolSlug: string,
    @Query() q: ListPublicBlogPostsQueryDto,
    @Req() req: Request,
  ) {
    return this.site.listPublicPosts(
      schoolSlug,
      q,
      buildVisitorHash(req.ip, req.get('user-agent')),
    );
  }

  @Get(':schoolSlug/posts/:postSlug')
  get(
    @Param('schoolSlug') schoolSlug: string,
    @Param('postSlug') postSlug: string,
    @Req() req: Request,
  ) {
    return this.site.getPublicPost(
      schoolSlug,
      postSlug,
      buildVisitorHash(req.ip, req.get('user-agent')),
    );
  }
}
