// Paths: https://docs.csgoempire.com/reference/llms.txt, checked 2026-12-25.
import { HttpClient, type HttpOptions } from "@/packages/infrastructure/http/http-client";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { getSktMetafakeResponse } from "@/contexts/trading/shared/external/csgoempire/http/socket-metadata.http.fake-adapter";
import { transactionsPage } from "@/contexts/trade-records/external/http/csgoempire/__mocks__/transactions.mock";
import { tradeNotFound } from "@/contexts/delivery/external/http/csgoempire/__mocks__/trade.mock";
import {
    automationStatus,
    checkTradesSuccess,
    updateAccessTokenMissing,
} from "@/contexts/delivery/external/http/csgoempire/__mocks__/trade-tracking.mock";
import type { CreateDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/create-deposit";
import type { CsgAccountFake } from "./csg-account.fake";
import { csgRefusal, rateLimited } from "./__mocks__/csg-failures.mock";
import type { CsgMarketFake } from "./csg-market.fake";
import { secondsOf } from "./csg-time.fake";

type Body = Record<string, unknown>;
type Answer = (params: string[], body: Body) => unknown;
type Options = HttpOptions<unknown, never>;
export type CsgCall = { call: string; body: Body; at: number };
type Route = [call: RegExp, answer: Answer];

export class CsgHttpClientFake extends HttpClient {
    readonly calls: CsgCall[] = [];
    private unplugged = false;
    private replyDelays: { call: RegExp; delayMs: number }[] = [];
    private readonly routes: Route[];

    constructor(
        private readonly market: CsgMarketFake,
        private readonly account: CsgAccountFake,
    ) {
        super();
        this.routes = [...this.accountRoutes(), ...this.buyingRoutes(), ...this.sellingRoutes()];
    }

    get<TResult>(path: string, options?: object): Promise<TResult> {
        return this.answer("GET", path, options);
    }

    post<TResult>(path: string, options?: object): Promise<TResult> {
        return this.answer("POST", path, options);
    }

    patch<TResult>(path: string, options?: object): Promise<TResult> {
        return this.answer("PATCH", path, options);
    }

    put<TResult>(path: string, options?: object): Promise<TResult> {
        return this.answer("PUT", path, options);
    }

    delete<TResult>(path: string, options?: object): Promise<TResult> {
        return this.answer("DELETE", path, options);
    }

    delayReplyOf(call: RegExp, delayMs: number): void {
        this.replyDelays.push({ call, delayMs });
    }

    callsTo(call: RegExp): string[] {
        return this.calls.filter((made) => call.test(made.call)).map((made) => made.call);
    }

    bodiesOf(call: RegExp): Body[] {
        return this.calls.filter((made) => call.test(made.call)).map(({ body }) => body);
    }

    unplug(): void {
        this.unplugged = true;
    }

    private async answer<TResult>(method: string, path: string, options: Options = {}): Promise<TResult> {
        const call = `${method} ${path}`;
        if (this.unplugged) return new Promise<never>(() => {});
        const body = (options.body ?? {}) as Body;
        this.calls.push({ call, body, at: Date.now() });
        const [reply] = await Promise.allSettled([this.reach(call, body)]);
        await this.waitForReply(call);
        if (reply.status === "rejected") throw this.reported(reply.reason, options);
        options.onStatus?.(HttpStatus.OK);
        return structuredClone(reply.value) as TResult;
    }

    private async reach(call: string, body: Body): Promise<unknown> {
        if (!this.market.requests.admits()) throw rateLimited();
        this.market.failures.beforeActing(call);
        const [route, answer] = this.routes.find(([known]) => known.test(call)) ?? [];
        if (!route || !answer) throw new Error(`The fake marketplace has no ${call}`);
        const result = answer(route.exec(call)!.slice(1), body);
        this.market.failures.afterActing(call);
        return result;
    }

    private async waitForReply(call: string): Promise<void> {
        const delay = this.replyDelays.find((known) => known.call.test(call));
        if (!delay) return;
        this.replyDelays = this.replyDelays.filter((known) => known !== delay);
        await new Promise<void>((resolve) => setTimeout(resolve, delay.delayMs));
    }

    private reported(error: unknown, options: Options): unknown {
        if (error instanceof HttpError && error.responded) options.onStatus?.(error.httpStatus);
        return error;
    }

    private accountRoutes(): Route[] {
        return [
            [/^GET \/metadata\/socket$/, () => this.metadata()],
            [/^GET \/user\/transactions\?page=(\d+)$/, ([page]) => this.transactions(Number(page))],
            [/^GET \/trading\/automation\/status$/, () => this.trackingStatus()],
            [/^POST \/trading\/automation\/check-trades$/, () => checkTradesSuccess],
            [/^PUT \/trading\/automation\/access-token$/, (_, body) => this.saveAccessToken(body)],
            [/^GET \/trading\/user\/trades$/, () => this.activeTrades()],
            [/^GET \/trading\/user\/trade\/(\d+)\/(\w+)$/, ([id, type]) => this.trade(Number(id), type)],
        ];
    }

    private buyingRoutes(): Route[] {
        const { auctions, purchases } = this.market;
        return [
            [/^GET \/trading\/user\/auctions$/, () => this.activeAuctions()],
            [
                /^POST \/trading\/deposit\/(\d+)\/bid$/,
                ([id], { bid_value }) => auctions.placeBid(this.account, Number(id), Number(bid_value)),
            ],
            [
                /^POST \/trading\/deposit\/(\d+)\/withdraw$/,
                ([id], { coin_value }) => auctions.withdraw(this.account, Number(id), Number(coin_value)),
            ],
            [/^POST \/trading\/deposit\/(\d+)\/received$/, ([id]) => purchases.markReceived(Number(id))],
            [/^POST \/trading\/deposit\/(\d+)\/dispute$/, ([id]) => purchases.dispute(Number(id))],
        ];
    }

    private sellingRoutes(): Route[] {
        const { deposits } = this.market;
        return [
            [/^GET \/trading\/user\/inventory$/, () => this.inventory()],
            [
                /^POST \/trading\/deposit$/,
                (_, body) => deposits.list(this.account, body as unknown as CreateDeposit.Request),
            ],
            [
                /^PATCH \/trading\/deposit\/(\d+)$/,
                ([id], { coin_value }) => deposits.changePrice(this.account, Number(id), Number(coin_value)),
            ],
            [/^POST \/trading\/deposit\/(\d+)\/cancel$/, ([id]) => deposits.cancel(this.account, Number(id))],
            [/^POST \/trading\/deposit\/(\d+)\/sell$/, ([id]) => deposits.sellNow(this.account, Number(id))],
            [/^POST \/trading\/deposit\/(\d+)\/sent$/, ([id]) => deposits.markSent(this.account, Number(id))],
        ];
    }

    private metadata() {
        const { id, name, steamId, balance } = this.account;
        const user = { ...getSktMetafakeResponse.user, id, steam_name: name, steam_id: steamId, balance };
        return { ...getSktMetafakeResponse, user };
    }

    private transactions(page: number) {
        return transactionsPage(this.market.transactionsOf(this.account), page);
    }

    private trackingStatus() {
        const { steamId: steam_id, tradeUrl: trade_url, accessTokenExpiresAt } = this.account;
        const token = {
            has_access_token: accessTokenExpiresAt !== null,
            access_token_expires_at: accessTokenExpiresAt,
        };
        return automationStatus({ steam_id, trade_url, ...token });
    }

    private saveAccessToken({ access_token }: Body) {
        if (!access_token) throw csgRefusal(HttpStatus.UNPROCESSABLE_ENTITY, updateAccessTokenMissing);
        this.account.saveAccessToken();
        return { success: true };
    }

    private activeAuctions() {
        return { success: true, active_auctions: this.market.auctions.activeOf(this.account) };
    }

    private activeTrades() {
        const deposits = this.market.deposits.activeOf(this.account);
        return { success: true, data: { deposits, withdrawals: this.market.purchases.activeOf(this.account) } };
    }

    private trade(id: number, type: string) {
        const sale = this.market.deposits.salesOf(this.account).find((known) => known.id === id);
        const trade = type === "deposit" ? sale?.active() : this.market.purchases.tradeFor(this.account, id);
        return trade ? { success: true, data: trade } : tradeNotFound;
    }

    private inventory() {
        const { items } = this.account;
        return { success: true, updatedAt: secondsOf(Date.now()), allowUpdate: true, data: items };
    }
}
