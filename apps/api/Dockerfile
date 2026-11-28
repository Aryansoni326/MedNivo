FROM node:24-alpine

WORKDIR /app

# Install pnpm matching workspace lockfile
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

# Copy workspace manifests
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/mobile-web/package.json apps/mobile-web/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/i18n/package.json packages/i18n/package.json

RUN pnpm install --frozen-lockfile

# Copy API and shared workspace packages
COPY packages ./packages
COPY apps/api ./apps/api

# Run the TypeScript API domain test suite (Node 24 --experimental-strip-types)
CMD ["pnpm", "--filter", "@mednivo/api", "test"]
