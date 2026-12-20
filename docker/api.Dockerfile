FROM node:24-bookworm-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@11.15.0 --activate
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
RUN pnpm install --frozen-lockfile --filter api...

COPY apps/api ./apps/api
RUN pnpm --filter api build \
  && find /app/node_modules /app/apps/api/node_modules -type f \( -name '*.map' -o -name '*.ts' ! -name '*.d.ts' \) -delete 2>/dev/null || true

FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/package.json ./apps/api/
COPY --from=build /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /app/apps/api/prisma ./apps/api/prisma
COPY --from=build /app/apps/api/prisma.config.ts ./apps/api/prisma.config.ts
COPY --from=build /app/apps/api/src ./apps/api/src
COPY --from=build /app/apps/api/dist ./apps/api/dist

RUN mkdir -p /app/apps/api/storage

WORKDIR /app/apps/api
EXPOSE 4000

CMD ["sh", "-c", "pnpm exec prisma migrate deploy && node dist/cli/sync-catalog.js && if [ \"$DEMO_SEED\" = \"true\" ]; then NODE_ENV=development pnpm exec tsx prisma/seed.ts && NODE_ENV=development pnpm exec tsx prisma/seed-demo.ts; fi && exec node dist/main.js"]
