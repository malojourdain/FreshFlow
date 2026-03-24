FROM oven/bun:1-alpine AS base
WORKDIR /app

# Install dependencies
COPY package.json bun.lock* ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/api/package.json ./packages/api/
RUN bun install --frozen-lockfile || bun install

# Copy source
COPY packages/shared ./packages/shared
COPY packages/api ./packages/api
COPY tsconfig.base.json ./

# Generate Prisma client
RUN cd packages/api && bunx prisma@6.12.0 generate --schema=src/prisma/schema.prisma

# Run migrations and start
EXPOSE 4000
CMD ["sh", "-c", "cd packages/api && bunx prisma@6.12.0 db push --schema=src/prisma/schema.prisma --skip-generate && bun run src/index.ts"]
