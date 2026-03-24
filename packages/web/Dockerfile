FROM oven/bun:1-alpine AS base
WORKDIR /app

# Install dependencies
COPY package.json bun.lock* ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/web/package.json ./packages/web/
RUN bun install --frozen-lockfile || bun install

# Copy source
COPY packages/shared ./packages/shared
COPY packages/web ./packages/web
COPY tsconfig.base.json ./

# Build Next.js
RUN cd packages/web && bun run build

EXPOSE 3000
CMD ["bun", "run", "--cwd", "packages/web", "start"]
