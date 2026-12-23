# bot-cs

A trading bot for CS2 skins on [CSGOEmpire](https://csgoempire.com), with a web app to control it.

Good prices in skin auctions last seconds, and somebody has to be there to bid, answer other bids, accept the trade on Steam and write down the result. bot-cs does that work for you: you choose the skins and the most you would pay, and it bids within those limits, receives what it wins and records every trade, so you know how much you really earned.

![The dashboard, with the profit of the month and the capital forecast](.github/assets/dashboard.png)

> Every number in the images of the web app is made up.

## Contents

- [Main features](#main-features)
    - [Auto bidding](#auto-bidding)
    - [Auto dispute](#auto-dispute)
    - [Trade records](#trade-records)
    - [Search and filters](#search-and-filters)
    - [Profit dashboard](#profit-dashboard)
- [Technologies](#technologies)
- [How to run](#how-to-run)
    - [What to install](#what-to-install)
    - [Try the web app with fake data](#try-the-web-app-with-fake-data)
    - [Run the bot](#run-the-bot)
    - [See the logs in Grafana](#see-the-logs-in-grafana)
    - [Run the checks](#run-the-checks)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Author and license](#author-and-license)

## Main features

### Auto bidding

Add a skin to your wanted items and set the most you would pay: a percentage over or under the recommended price, or a fixed value.

![Adding a skin to the wanted items with a max price of 5% below the recommended price](.github/assets/add-wanted-item.gif)

The bot watches new items in real time and bids on the ones that fit. When someone bids higher, it bids again, and it leaves the auction when the next bid would pass your max. It never bids more than your available balance.

![The bot's log: it bids 440, another buyer bids 444, and it answers with 448](.github/assets/counter-bid.gif)

_A real auction from the bot's log. Values are in cents of a coin: 440 is 4.40 coins._

### Auto dispute

After a win, the bot waits for the seller's trade offer on Steam and accepts only the one that delivers exactly the item it bought. If that offer never arrives, it opens a dispute on CSGOEmpire 5 minutes before the trade's deadline.

![The bot's log: no offer arrives, and the trade is disputed before its deadline](.github/assets/auto-dispute.gif)

_The bot's own code running on a simulated trade._

### Trade records

Every trade is recorded from the purchase to the money in your account: status, float, cost, sale price, profit, return and how long it took. Trades you made by hand on CSGOEmpire are found and recorded too.

![Scrolling through the history of trades](.github/assets/trade-records.gif)

### Search and filters

Search the records by skin, filter them by status or by who made the trade (the bot or you), and sort them by columns such as return or date.

![Filtering the trades by status](.github/assets/filter-records.gif)

### Profit dashboard

See the realized profit, average return, average trade time and money in open trades, for any period and in the currency you choose.

![Reading the profit of each day on the chart](.github/assets/profit-chart.gif)

The forecast shows how your capital would grow if the bot kept the same pace. It's an estimate, not a promise.

![Changing the forecast from 12 to 24 and 6 months](.github/assets/capital-forecast.gif)

## Technologies

<h3 align="center">Both apps</h3>

<p align="center">
  <a href="https://bun.com"><img src=".github/assets/icons/bun.svg" width="84" height="84" alt="Bun" title="Bun" /></a>
  <a href="https://www.typescriptlang.org"><img src=".github/assets/icons/typescript.svg" width="84" height="84" alt="TypeScript" title="TypeScript" /></a>
  <a href="https://axios-http.com"><img src=".github/assets/icons/axios.svg" width="84" height="84" alt="Axios" title="Axios" /></a>
  <a href="https://eslint.org"><img src=".github/assets/icons/eslint.svg" width="84" height="84" alt="ESLint" title="ESLint" /></a>
  <a href="https://prettier.io"><img src=".github/assets/icons/prettier.svg" width="84" height="84" alt="Prettier" title="Prettier" /></a>
</p>

<h3 align="center">Bot</h3>

<p align="center">
  <a href="https://expressjs.com"><img src=".github/assets/icons/express.svg" width="84" height="84" alt="Express" title="Express" /></a>
  <a href="https://zod.dev"><img src=".github/assets/icons/zod.svg" width="84" height="84" alt="Zod" title="Zod" /></a>
  <a href="https://socket.io"><img src=".github/assets/icons/socket-io.svg" width="84" height="84" alt="Socket.IO" title="Socket.IO" /></a>
  <a href="https://github.com/DoctorMcKay/node-steam-user"><img src=".github/assets/icons/steam.svg" width="84" height="84" alt="Steam" title="Steam" /></a>
  <a href="https://sqlite.org"><img src=".github/assets/icons/sqlite.svg" width="84" height="84" alt="SQLite" title="SQLite" /></a>
  <a href="https://orm.drizzle.team"><img src=".github/assets/icons/drizzle.svg" width="84" height="84" alt="Drizzle" title="Drizzle" /></a>
  <a href="https://www.openapis.org"><img src=".github/assets/icons/openapi.svg" width="84" height="84" alt="OpenAPI" title="OpenAPI" /></a>
  <a href="https://scalar.com"><img src=".github/assets/icons/scalar.svg" width="84" height="84" alt="Scalar" title="Scalar" /></a>
</p>

<p align="center"><sub>Also: Inversify, decimal.js, Husky, zod-openapi, steam-user, steamcommunity, steam-tradeoffer-manager and steam-totp</sub></p>

<h3 align="center">Web app</h3>

<p align="center">
  <a href="https://react.dev"><img src=".github/assets/icons/react.svg" width="84" height="84" alt="React" title="React" /></a>
  <a href="https://vite.dev"><img src=".github/assets/icons/vite.svg" width="84" height="84" alt="Vite" title="Vite" /></a>
  <a href="https://tanstack.com"><img src=".github/assets/icons/tanstack.svg" width="84" height="84" alt="TanStack" title="TanStack" /></a>
  <a href="https://tailwindcss.com"><img src=".github/assets/icons/tailwind.svg" width="84" height="84" alt="Tailwind" title="Tailwind" /></a>
  <a href="https://ui.shadcn.com"><img src=".github/assets/icons/shadcn-ui.svg" width="84" height="84" alt="shadcn/ui" title="shadcn/ui" /></a>
  <a href="https://date-fns.org"><img src=".github/assets/icons/date-fns.svg" width="84" height="84" alt="date-fns" title="date-fns" /></a>
  <a href="https://lucide.dev"><img src=".github/assets/icons/lucide.svg" width="84" height="84" alt="Lucide" title="Lucide" /></a>
</p>

<p align="center"><sub>Also: TanStack Router, Query and Virtual, Zustand, Base UI, Recharts and NumberFlow</sub></p>

<h3 align="center">Tests</h3>

<p align="center">
  <a href="https://bun.com/docs/test"><img src=".github/assets/icons/bun-test.svg" width="84" height="84" alt="Bun test" title="Bun test" /></a>
  <a href="https://testing-library.com"><img src=".github/assets/icons/testing-lib.svg" width="84" height="84" alt="Testing Lib" title="Testing Lib" /></a>
  <a href="https://mswjs.io"><img src=".github/assets/icons/msw.svg" width="84" height="84" alt="MSW" title="MSW" /></a>
  <a href="https://playwright.dev"><img src=".github/assets/icons/playwright.svg" width="84" height="84" alt="Playwright" title="Playwright" /></a>
</p>

<p align="center"><sub>Also: happy-dom</sub></p>

<h3 align="center">Observability</h3>

<p align="center">
  <a href="https://getpino.io"><img src=".github/assets/icons/pino.svg" width="84" height="84" alt="Pino" title="Pino" /></a>
  <a href="https://grafana.com"><img src=".github/assets/icons/grafana.svg" width="84" height="84" alt="Grafana" title="Grafana" /></a>
  <a href="https://www.docker.com"><img src=".github/assets/icons/docker.svg" width="84" height="84" alt="Docker" title="Docker" /></a>
</p>

<p align="center"><sub>Also: Loki and Alloy</sub></p>

The bot follows Domain-Driven Design, Clean Architecture and CQRS. The reasons behind each decision are in [`adr/`](adr/README.md) (bot) and [`web/adr/`](web/adr/README.md) (web app).

## How to run

### What to install

| Tool                                                      | Needed for                                |
| --------------------------------------------------------- | ----------------------------------------- |
| [Git](https://git-scm.com)                                | Downloading the project                   |
| [Bun](https://bun.com/docs/installation) 1.4 or newer     | Running the bot and the web app           |
| [Node.js](https://nodejs.org) 24 or newer                 | Tools the web app uses                    |
| [Docker](https://docs.docker.com/get-started/get-docker/) | Only to see the logs in Grafana, optional |

To trade, you also need:

- a CSGOEmpire account and its API key;
- your Steam login and the `shared_secret` and `identity_secret` of its mobile authenticator, so the bot can accept the items it buys.

Then download the project and install its dependencies:

```bash
git clone https://github.com/DFedizko/bot-cs.git
cd bot-cs
bun install
cd web && bun install && cd ..
```

### Try the web app with fake data

This needs no account, no key and no bot running:

```bash
cd web
bun run dev:mocks
```

Open http://localhost:5173.

### Run the bot

1. Create your settings file:

    ```bash
    cp .env.example .env
    ```

2. Fill in `.env`. The file explains every setting; these are the main ones:

    | Setting              | What it is                                                                                 |
    | -------------------- | ------------------------------------------------------------------------------------------ |
    | `NODE_ENV`           | `development` only logs what it would do. **`production` spends real money.**              |
    | `CSGOEMPIRE_API_KEY` | Your CSGOEmpire API key                                                                    |
    | `HTTP_PORT`          | Port of the bot's API. Keep `3000`: the web app looks for the bot there                    |
    | `STEAM_ACCOUNTS`     | Your Steam login and authenticator secrets. Without it, the bot can't accept trades itself |

    Never commit or share this file: it gives access to your accounts.

3. Start the bot. It creates its database by itself:

    ```bash
    bun run dev
    ```

    The API answers at http://localhost:3000. In `development`, its docs are at http://localhost:3000/docs.

4. In another terminal, start the web app:

    ```bash
    cd web
    bun run dev
    ```

    Open http://localhost:5173 and add your first wanted item.

Start in `development` and watch what the bot would do before you switch to `production`.

### See the logs in Grafana

The bot writes its logs to `logs/`. To search them and see them in dashboards, open Docker and run, from the project's root:

```bash
bun run observability:up
```

Open http://localhost:3300. There is no login, and it answers only on your computer. To stop it:

```bash
bun run observability:down
```

It's optional: the bot works the same without it. More in [ADR-0011](adr/0011-structured-logs-read-in-a-local-grafana.md).

### Run the checks

| Check     | Bot (project's root) | Web app (`cd web`)  |
| --------- | -------------------- | ------------------- |
| Tests     | `bun test`           | `bun run test`      |
| E2E tests | none                 | `bun run test:e2e`  |
| Types     | `bunx tsc --noEmit`  | `bun run typecheck` |
| Lint      | `bun run lint`       | `bun run lint`      |

The first time, download the browser for the E2E tests with `cd web && bunx playwright install chromium`.

## Architecture

The bot is built with **DDD + CQRS + ES**:

- **Domain-Driven Design (DDD):** the code is split into bounded contexts, each with its own language and rules. Bidding is the core, and the others support it.
- **Command Query Responsibility Segregation (CQRS):** commands change the state and queries only read it, each through its own handlers.
- **Event Sourcing (ES):** used in trade records only. Every step of a trade is saved as an event, and the trade's current state is built from its events.

A context never runs another context's commands. It publishes an integration event, and the contexts that care about it react.

The context map shows the bounded contexts and how they connect to each other, to the marketplace (CSGOEmpire) and to Steam:

![The context map: bidding and deposit, inside trading, connect with catalog, delivery and trade records; the marketplace and Steam are outside systems](.github/assets/context-map.png)

The details are in [`src/ARCHITECTURE.md`](src/ARCHITECTURE.md), and the reasons behind each decision are in [`adr/`](adr/README.md).

## Project structure

| Folder        | What is inside                                                         |
| ------------- | ---------------------------------------------------------------------- |
| `src/`        | The bot, explained in [`src/ARCHITECTURE.md`](src/ARCHITECTURE.md)     |
| `test/`       | The bot's tests                                                        |
| `migrations/` | The database's changes, applied when the bot starts                    |
| `web/`        | The web app, explained in [`web/ARCHITECTURE.md`](web/ARCHITECTURE.md) |
| `adr/`        | The bot's architecture decisions                                       |

## Author and license

Created and maintained by [DFedizko](https://github.com/DFedizko).

This project has no license yet, so all rights are reserved: you can read the code here, but you need the author's permission to use, change or share it.

bot-cs is an independent project, not affiliated with CSGOEmpire, Valve or Steam. It trades real money, and you use it at your own risk.
