import type { Container } from "inversify";
import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import { COMMAND_BUS, HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import type { Command } from "@/packages/building-blocks/command";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { ACCOUNT_REPOSITORY, WANTED_ITEM_REPOSITORY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { buildWantedItem } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";
import { maxForValue } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import { TRADE_RECORD_REPOSITORY } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { CsgMarketFake } from "@/contexts/trading/shared/external/csgoempire/market/csg-market.fake";
import type { CsgHttpClientFake } from "@/contexts/trading/shared/external/csgoempire/market/csg-http-client.fake";
import { SteamNetworkFake } from "@/contexts/delivery/external/steam/network/steam-network.fake";
import type { SteamNetworkLibrariesFake } from "@/contexts/delivery/external/steam/network/steam-network-libraries.fake";
import { ACCOUNT_ID, SELLER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import {
    BUYER_STEAM_ID,
    BUYER_TRADE_URL,
    STRANGER_STEAM_ID,
} from "@/contexts/delivery/domain/__builders__/sale.builder";
import { liveExternals } from "./live-externals.builder";

export const SECOND = 1_000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
const STARTED_AT = Date.parse("2026-12-20T12:00:00Z");
export const OUR_STEAM_ID = "76561198000000042";
const OUR_TRADE_URL = "https://steamcommunity.com/tradeoffer/new/?partner=39734314&token=our-tok1";
const BALANCE = 10_000;

const nextTurn = globalThis.setImmediate;
const settle = (): Promise<void> => new Promise((resolve) => void nextTurn(resolve));

export class LiveWorld {
    readonly market = new CsgMarketFake();
    readonly steam = new SteamNetworkFake();
    readonly account;
    readonly buyer;
    bot!: Container;
    http!: CsgHttpClientFake;
    private steamLibraries!: SteamNetworkLibrariesFake;

    private constructor(balance: number) {
        const ours = { id: ACCOUNT_ID, name: "our-account", steamId: OUR_STEAM_ID, tradeUrl: OUR_TRADE_URL, balance };
        const buyer = { name: "a-buyer", steamId: BUYER_STEAM_ID, tradeUrl: BUYER_TRADE_URL, balance };
        this.account = this.market.join(ours);
        this.buyer = this.market.join({ ...buyer, id: ACCOUNT_ID + 1 });
        [OUR_STEAM_ID, SELLER_STEAM_ID, BUYER_STEAM_ID, STRANGER_STEAM_ID].forEach((id) => this.steam.join(id));
    }

    static async open(balance = BALANCE): Promise<LiveWorld> {
        jest.useFakeTimers({ now: STARTED_AT });
        const world = new LiveWorld(balance);
        await world.start();
        return world;
    }

    async close(): Promise<void> {
        await this.bot.get(HTTP_SERVER).close();
        jest.useRealTimers();
    }

    async restart(downtimeMs = SECOND): Promise<void> {
        const saved = this.bot.get(DATABASE).$client.serialize();
        await this.crash();
        await this.pass(downtimeMs);
        this.account.openSocket();
        await this.start(saved);
    }

    async pass(durationMs: number, stepMs = SECOND): Promise<void> {
        const steps = Math.ceil(durationMs / stepMs);
        await Array.from({ length: steps }).reduce<Promise<void>>(
            (previous) => previous.then(() => this.step(stepMs)),
            settle(),
        );
    }

    async wants(marketName: string, maxCents: number): Promise<void> {
        const wanted = { accountId: ACCOUNT_ID, name: marketName, maxFor: maxForValue(maxCents) };
        await this.bot.get(WANTED_ITEM_REPOSITORY).save(buildWantedItem(wanted));
    }

    async dispatch(command: Command): Promise<void> {
        await (await this.bot.getAsync(COMMAND_BUS)).dispatch(command);
    }

    async coins(): Promise<{ total: number; reserved: number }> {
        const account = await this.bot.get(ACCOUNT_REPOSITORY).findById(new AccountId(ACCOUNT_ID));
        return { total: account?.getTotalAmount() ?? 0, reserved: account?.getReservedAmount() ?? 0 };
    }

    async availableCoins(): Promise<number> {
        const { total, reserved } = await this.coins();
        return total - reserved;
    }

    async recordOf(depositId: number) {
        const purchaseId = this.market.purchases.idOf(depositId);
        return (await this.bot.get(TRADE_RECORD_REPOSITORY).findByPurchaseId(purchaseId))?.toPrimitives();
    }

    bidsOn(depositId: number): number[] {
        return this.http
            .bodiesOf(new RegExp(`^POST /trading/deposit/${depositId}/bid$`))
            .map(({ bid_value }) => Number(bid_value));
    }

    events(event: string) {
        return logged(this.bot).entriesOf(event);
    }

    alerts() {
        return logged(this.bot).entries.filter(({ fields }) => "alert" in fields);
    }

    private async step(stepMs: number): Promise<void> {
        jest.advanceTimersByTime(stepMs);
        await settle();
    }

    private async start(saved?: Uint8Array): Promise<void> {
        this.http = this.market.clientFor(this.account);
        this.steamLibraries = this.steam.librariesFor(OUR_STEAM_ID);
        const providers = { http: this.http, socket: this.account.socket, steam: this.steamLibraries };
        this.bot = testContainer("production", liveExternals(providers));
        if (saved) this.bot.rebind(DATABASE).toConstantValue(drizzle({ client: Database.deserialize(saved) }));
        await new Bootstrap(this.bot).run();
        await this.pass(SECOND);
    }

    private async crash(): Promise<void> {
        this.http.unplug();
        this.steamLibraries.unplug();
        await this.bot.get(HTTP_SERVER).close();
    }
}
