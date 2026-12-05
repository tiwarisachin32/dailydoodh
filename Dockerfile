# syntax=docker/dockerfile:1

FROM oven/bun:1.4.5-slim AS bun-bin

# ---------------------------------------------------------------------------
# Stage 1: Install production-only runtime dependencies reproducibly
# ---------------------------------------------------------------------------
FROM node:22.21.1-bookworm-slim AS prod-deps
WORKDIR /app

COPY --from=bun-bin /usr/local/bin/bun /usr/local/bin/bun
COPY package.json bun.lock ./

RUN bun install --frozen-lockfile --production

# ---------------------------------------------------------------------------
# Stage 2: Build compiled React + Vite frontend bundle
# ---------------------------------------------------------------------------
FROM node:22.21.1-bookworm-slim AS builder
WORKDIR /app

COPY --from=bun-bin /usr/local/bin/bun /usr/local/bin/bun
COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY index.html tsconfig.json vite.config.ts ./
COPY src ./src
COPY public ./public

# Vite build strips workspace-only assets (e.g. dist/assets/aistudio) via closeBundle
RUN bun run build

# ---------------------------------------------------------------------------
# Stage 3: Minimal non-root Node.js 22 LTS production runtime
# ---------------------------------------------------------------------------
FROM node:22.21.1-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000

COPY --chown=node:node package.json server.ts ./
COPY --chown=node:node server/src ./server/src
COPY --chown=node:node server/assets ./server/assets
COPY --chown=node:node public/assets/brand ./public/assets/brand
COPY --chown=node:node public/manifest.webmanifest ./public/manifest.webmanifest
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/ready').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "server.ts"]
