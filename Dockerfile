# The production image for sn0-y.moe: Bun builds the static site, nginx serves it.
# Dokploy builds this file on a push to main. See docs/deploy.md.

FROM oven/bun:1.4.5 AS build
WORKDIR /app
# Manifests first, so a content change doesn't reinstall dependencies.
COPY package.json bun.lock bunfig.toml ./
COPY apps/web/package.json apps/web/
COPY packages packages
RUN bun install --frozen-lockfile
COPY tsconfig.json ./
COPY apps/web apps/web
# The site imports its tokens, fonts and images from here.
COPY docs/design-system docs/design-system
RUN bun run --cwd apps/web build

FROM nginx:1.30-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q --spider http://127.0.0.1/ || exit 1
