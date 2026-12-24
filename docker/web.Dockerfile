# syntax=docker/dockerfile:1
# Angular SSR (Node) + static browser assets, served behind Nginx in compose.
ARG NODE_VERSION=22-alpine
FROM node:${NODE_VERSION} AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@12.4.2 --activate
WORKDIR /repo

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml nx.json tsconfig.base.json ./
# frontend deps live in root package.json; copy app manifests referenced by workspace.
# frontend has no package.json; root package.json holds its deps.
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
COPY . .
# Build browser + server bundles (SSR). Output: dist/apps/frontend/{browser,server}
RUN pnpm run ngx-theme-stack:sync && pnpm run ngx-iconify-stack:generate-icons \
 && npx nx build frontend --configuration=production --skip-nx-cache

FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /repo/dist/apps/frontend ./dist/apps/frontend
COPY --from=build /repo/node_modules ./node_modules
COPY --from=build /repo/package.json ./package.json
EXPOSE 4000
# Angular SSR Node server (listens on PORT, defaults 4000).
CMD ["node", "dist/apps/frontend/server/server.mjs"]
