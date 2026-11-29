# Build context: repository root  (docker build -f apps/api/Dockerfile .)
#
# No build step: Node runs TypeScript directly (type stripping, Node >= 22.18).

# ---- 1. Install production dependencies only ----
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY e2e/package.json e2e/
RUN npm ci --omit=dev --workspace=@fulldo/api --ignore-scripts

# ---- 2. Runtime image ----
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

# SQLite file lives on a volume so data survives container restarts.
RUN mkdir /data && chown node:node /data
ENV DATABASE_URL=file:/data/todos.db
VOLUME /data

USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "apps/api/src/index.ts"]
