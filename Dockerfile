FROM oven/bun:1.4.5-slim AS dependencies
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production --ignore-scripts

FROM oven/bun:1.4.5-slim
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY migrations ./migrations
COPY src ./src
USER bun
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s --start-interval=5s --retries=3 \
    CMD ["bun", "-e", "const { ok } = await fetch(`http://127.0.0.1:${process.env.HTTP_PORT}/health`); process.exit(ok ? 0 : 1)"]
ENTRYPOINT ["bun", "src/main.ts"]
