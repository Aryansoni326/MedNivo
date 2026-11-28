FROM node:24-alpine

WORKDIR /app

# Install pnpm matching workspace lockfile
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

# Copy workspace manifests first for layer caching
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/mobile-web/package.json apps/mobile-web/package.json
COPY apps/api/package.json apps/api/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/i18n/package.json packages/i18n/package.json

# Install all workspace dependencies cleanly
RUN pnpm install --frozen-lockfile

# Copy monorepo source (mobile-web imports @mednivo/* and apps/api/src/*)
COPY . .

EXPOSE 3000

# Bind Vite dev server to 0.0.0.0:3000 (via package.json dev script)
CMD ["pnpm", "--filter", "@mednivo/mobile-web", "dev"]
