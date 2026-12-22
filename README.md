# bot-cs

To install dependencies:

```bash
bun install
```

To run, copy `.env.example` to `.env`, fill it in, then:

```bash
bun src/main.ts
```

## See the logs

The bot writes its logs to `logs/`. To read them in a local Grafana, start Docker, then:

```bash
bun run observability:up
```

Open http://localhost:3300 (no login; it answers only on this computer). To stop it:

```bash
bun run observability:down
```

The bot works the same with Grafana off. The decision is in [ADR-0011](adr/0011-structured-logs-read-in-a-local-grafana.md).

This project was created using `bun init` in bun v1.3.2. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
