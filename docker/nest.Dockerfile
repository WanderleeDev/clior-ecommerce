# syntax=docker/dockerfile:1
# Generic NestJS microservice image.
# Build: docker build -f docker/nest.Dockerfile --build-arg SERVICE=auth-service -t clior-auth .
ARG NODE_VERSION=22-alpine
FROM node:${NODE_VERSION} AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@12.4.2 --activate
WORKDIR /repo

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml nx.json tsconfig.base.json ./
COPY apps/api-gateway/package.json apps/api-gateway/package.json
COPY apps/auth-service/package.json apps/auth-service/package.json
COPY apps/user-service/package.json apps/user-service/package.json
COPY apps/notification-service/package.json apps/notification-service/package.json
COPY apps/payment-service/package.json apps/payment-service/package.json
COPY apps/subscription-service/package.json apps/subscription-service/package.json
COPY apps/catalog-service/package.json apps/catalog-service/package.json
COPY apps/order-service/package.json apps/order-service/package.json
COPY apps/review-service/package.json apps/review-service/package.json
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store pnpm install --frozen-lockfile

FROM deps AS build
ARG SERVICE
COPY apps/${SERVICE} apps/${SERVICE}
# Generate Prisma client when the service has a schema (needed for the build).
RUN if [ -f "apps/${SERVICE}/prisma/schema.prisma" ] || ls apps/${SERVICE}/prisma/models/*.prisma >/dev/null 2>&1; then \
      cd "apps/${SERVICE}" && npx prisma generate; \
    fi
RUN cd "apps/${SERVICE}" && npx nest build

FROM base AS runner
ARG SERVICE
ENV NODE_ENV=production
WORKDIR /repo
# Workspace-hoisted node_modules (includes prisma CLI + runtime deps).
COPY --from=deps /repo/node_modules ./node_modules
COPY --from=deps /repo/package.json ./package.json
# Built service (dist + prisma schema/config + source needed by prisma config).
COPY --from=build /repo/apps/${SERVICE} ./apps/${SERVICE}
# Restore per-service node_modules symlinks from deps if pnpm created them (build COPY overwrote).
RUN --mount=type=bind,from=deps,source=/repo/apps,target=/deps-apps \
    if [ -d "/deps-apps/${SERVICE}/node_modules" ]; then rm -rf "./apps/${SERVICE}/node_modules" && cp -a "/deps-apps/${SERVICE}/node_modules" "./apps/${SERVICE}/node_modules"; fi
WORKDIR /repo/apps/${SERVICE}
EXPOSE 3000
# nest-cli with rootDir "." emits dist/src/main.js
CMD ["node", "dist/src/main.js"]
