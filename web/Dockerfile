FROM oven/bun:1.5.0-slim AS bun

FROM node:24.21.0-slim AS build
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production --ignore-scripts
COPY web/package.json web/bun.lock ./web/
RUN bun install --cwd web --frozen-lockfile
COPY tsconfig.json ./
COPY src ./src
COPY web ./web
ENV VITE_BOT_API_URL=/bot-api
RUN bun run --cwd web build

FROM caddy:2.11.9-alpine
COPY web/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/web/dist /srv
RUN chown nobody:nobody /data
USER nobody
