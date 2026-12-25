import SteamTotp from "steam-totp";
import TradeOfferManager from "steam-tradeoffer-manager";
import type { LogFields, Logger } from "@/packages/application/logger";
import { describeCall, NO_SUMMARY, summarizeSent, summarizeStatus, type SteamCallScope } from "./steam-call-scope";
import type { Stopwatch } from "@/packages/application/stopwatch";
import { STEAM_LOG_EVENTS } from "../../infrastructure/steam/steam.log-events";
import type { SteamLogin } from "../../infrastructure/steam/steam-login";
import type { SteamTradeSession } from "../../infrastructure/steam/steam-trade-session";
import type {
    SteamAcceptStatus,
    SteamEconItem,
    SteamOfferState,
    SteamTradeOffer,
} from "../../infrastructure/steam/steam-trade-offer";
import type { SteamWebAccessToken } from "../../infrastructure/steam/steam-access-token-reader";
import type { SteamOfferSent, SteamOfferToSend } from "../../infrastructure/steam/steam-offer-sender";
import { SteamTradeError } from "../../infrastructure/steam/errors/steam-trade.error";
import { SteamLoginError } from "./errors/steam-login.error";
import { readSessionAccessToken } from "./steam-session-token";
import type { SteamLoginPause } from "./steam-login-pause";
import type { SteamRetry } from "./steam-retry";
import type { SteamLibraries, SteamLibraryItem, SteamLibraryOffer } from "./steam-libraries";
import type { SteamCall } from "./steam-call";
import type { SteamCallContext } from "../../infrastructure/steam/steam-call-context";
import { mapLibraryItem, mapLibraryOffer } from "./steam-library-mapping";

export type SteamTradeSessionDeps = {
    logger: Logger;
    stopwatch: Stopwatch;
    retry: SteamRetry;
    pause: SteamLoginPause;
    libraries: SteamLibraries;
    call: SteamCall;
};

const LOGIN_TIMEOUT_MS = 60_000;
const SESSION_ERRORS = /not logged in|notloggedon|session expired/i;
const STEAM_GUARD_REFUSED = "Steam Guard asked for a code the shared secret could not provide";
const LOGIN_TIMED_OUT = "Steam login timed out";
const LOGIN_PAUSED = "paused after a refused login";
const PARTNER_MISMATCH = "The trade url's partner is not the verified partner";
const ITEM_NOT_ADDED = "The sold item could not be added to the offer";
const NO_OFFER_ID = "Steam sent the offer without an id";
const TRADABLE_ONLY = true;
const NO_CUTOFF = null;
const RATE_LIMITED = /429|rate ?limit|too many requests/i;

type OffersPicker = (sent: SteamLibraryOffer[], received: SteamLibraryOffer[]) => SteamLibraryOffer[];
type WebSessionHandler = (sessionId: string, cookies: string[]) => void;

export class SteamTradeSessionAdapter implements SteamTradeSession {
    private readonly client: SteamLibraries["client"];
    private readonly community: SteamLibraries["community"];
    private readonly manager: SteamLibraries["manager"];
    private readonly logger: Logger;
    private readonly stopwatch: Stopwatch;
    private readonly retry: SteamRetry;
    private readonly pause: SteamLoginPause;
    private readonly call: SteamCall;
    private session?: Promise<void>;
    private refuseLogin?: (error: Error) => void;
    private loggingIn = false;
    private webCookies: string[] = [];

    constructor(
        private readonly login: SteamLogin,
        deps: SteamTradeSessionDeps,
    ) {
        ({ logger: this.logger, stopwatch: this.stopwatch, retry: this.retry, pause: this.pause } = deps);
        this.call = deps.call;
        ({ client: this.client, community: this.community, manager: this.manager } = deps.libraries);
        this.client.on("error", (error) => this.onClientError(error));
        this.client.on("steamGuard", () => this.refuseLogin?.(new SteamLoginError(STEAM_GUARD_REFUSED)));
        this.client.on("disconnected", () => this.forgetSession());
        this.manager.on("sessionExpired", () => this.forgetSession());
    }

    getReceivedActiveOffers(context?: SteamCallContext): Promise<SteamTradeOffer[]> {
        return this.listOffers({ context }, NO_CUTOFF, (_sent, received) => received);
    }

    getReceivedOffersSince(since: Date): Promise<SteamTradeOffer[]> {
        return this.listOffers({ isSingleTry: true }, since, (_sent, received) => received);
    }

    getSentOffersSince(since: Date): Promise<SteamTradeOffer[]> {
        return this.listOffers({}, since, (sent) => sent);
    }

    private listOffers(scope: SteamCallScope, since: Date | null, pick: OffersPicker): Promise<SteamTradeOffer[]> {
        return this.withSession("getOffers", scope, async () => {
            const offers = await this.call.run<SteamLibraryOffer[]>("getOffers", (resolve, reject) =>
                this.manager.getOffers(TradeOfferManager.EOfferFilter.ActiveOnly, since, (error, sent, received) =>
                    error ? reject(error) : resolve(pick(sent, received)),
                ),
            );
            return offers.map(mapLibraryOffer);
        });
    }

    async getOffer(offerId: string): Promise<SteamTradeOffer> {
        return mapLibraryOffer(await this.loadOffer({ tradeOfferId: offerId }, offerId));
    }

    getTradableItems(appId: number, contextId: string): Promise<SteamEconItem[]> {
        return this.withSession("getInventoryContents", {}, async () => {
            const items = await this.call.run<SteamLibraryItem[]>("getInventoryContents", (resolve, reject) =>
                this.manager.getInventoryContents(appId, Number(contextId), TRADABLE_ONLY, (error, inventory) =>
                    error ? reject(error) : resolve(inventory),
                ),
            );
            return items.map(mapLibraryItem);
        });
    }

    async sendOffer(toSend: SteamOfferToSend): Promise<SteamOfferSent> {
        await this.openSession();
        return this.logFailure("send", {}, () => this.send(toSend), summarizeSent);
    }

    private async send(toSend: SteamOfferToSend): Promise<SteamOfferSent> {
        const offer = this.manager.createOffer(toSend.tradeUrl);
        if (offer.partner.getSteamID64() !== toSend.partnerSteamId) throw new SteamTradeError(PARTNER_MISMATCH);
        if (!offer.addMyItem(toSend.item as SteamLibraryItem)) throw new SteamTradeError(ITEM_NOT_ADDED);
        const status = await this.call.run<SteamOfferSent["status"]>("send", (resolve, reject) =>
            offer.send((error, sent) => (error ? reject(error) : resolve(sent))),
        );
        if (!offer.id) throw new SteamTradeError(NO_OFFER_ID);
        return { id: offer.id, status };
    }

    async getOfferState(offerId: string, context?: SteamCallContext): Promise<SteamOfferState> {
        return (await this.loadOffer({ context, tradeOfferId: offerId }, offerId)).state as SteamOfferState;
    }

    async acceptOffer(offerId: string, context?: SteamCallContext): Promise<SteamAcceptStatus> {
        const scope = { context, tradeOfferId: offerId };
        const offer = await this.loadOffer(scope, offerId);
        return this.logFailure(
            "accept",
            scope,
            () =>
                this.call.run<SteamAcceptStatus>("accept", (resolve, reject) =>
                    offer.accept(false, (error, status) => (error ? reject(error) : resolve(status))),
                ),
            summarizeStatus,
        );
    }

    async cancelOffer(offerId: string): Promise<void> {
        const scope = { tradeOfferId: offerId };
        const offer = await this.loadOffer(scope, offerId);
        await this.logFailure("decline", scope, () =>
            this.call.run<void>("decline", (resolve, reject) =>
                offer.decline((error) => (error ? reject(error) : resolve())),
            ),
        );
    }

    confirmOffer(offerId: string): Promise<void> {
        return this.withSession("confirm", { tradeOfferId: offerId }, () =>
            this.call.run<void>("confirm", (resolve, reject) =>
                this.community.acceptConfirmationForObject(this.login.identitySecret, offerId, (error) =>
                    error ? reject(error) : resolve(),
                ),
            ),
        );
    }

    async getWebAccessToken(): Promise<SteamWebAccessToken> {
        await this.refreshWebSession();
        await this.openSession();
        return readSessionAccessToken(this.webCookies, this.client.steamID?.getSteamID64());
    }

    private async refreshWebSession(): Promise<void> {
        await this.openSession();
        if (!this.loggingIn) this.forgetSession();
    }

    private withSession<T>(step: string, scope: SteamCallScope, action: () => Promise<T>): Promise<T> {
        return this.logFailure(step, scope, () =>
            (scope.isSingleTry ? this.retry.once() : this.retry).run(
                async () => {
                    await this.ensureSession();
                    return action().catch((error: Error) => this.forgetExpiredSession(error));
                },
                (error, delayMs) => this.onRetry(step, scope, error, delayMs),
            ),
        );
    }

    private async logFailure<T>(
        step: string,
        scope: SteamCallScope,
        action: () => Promise<T>,
        summarize: (result: T) => LogFields = NO_SUMMARY,
    ): Promise<T> {
        const elapsedMs = this.stopwatch.start();
        try {
            const result = await action();
            this.logger.debug(STEAM_LOG_EVENTS.CALL, {
                ...describeCall(step, this.login.accountName, scope),
                latencyMs: elapsedMs(),
                ...summarize(result),
            });
            return result;
        } catch (error) {
            const fields = {
                ...describeCall(step, this.login.accountName, scope),
                latencyMs: elapsedMs(),
                rateLimited: error instanceof Error && RATE_LIMITED.test(error.message),
            };
            this.logger.error(STEAM_LOG_EVENTS.CALL_FAILED, fields, error);
            throw error;
        }
    }

    private onRetry(step: string, scope: SteamCallScope, error: Error, delayMs: number): void {
        const event = RATE_LIMITED.test(error.message) ? STEAM_LOG_EVENTS.RATE_LIMITED : STEAM_LOG_EVENTS.CALL_RETRY;
        this.logger.warn(event, { ...describeCall(step, this.login.accountName, scope), delayMs }, error);
    }

    private openSession(): Promise<void> {
        return this.withSession("login", {}, () => Promise.resolve());
    }

    private ensureSession(): Promise<void> {
        if (this.pause.isPaused()) return Promise.reject(new SteamLoginError(LOGIN_PAUSED));
        this.session ??= this.logIn().catch((error: Error) => this.onLoginRefused(error));
        return this.session;
    }

    private logIn(): Promise<void> {
        let onWebSession: WebSessionHandler = () => {};
        let timeout: ReturnType<typeof setTimeout> | undefined;
        this.loggingIn = true;
        return new Promise<void>((resolve, reject) => {
            timeout = setTimeout(() => reject(new Error(LOGIN_TIMED_OUT)), LOGIN_TIMEOUT_MS);
            this.refuseLogin = reject;
            onWebSession = (_sessionId, cookies) => this.useCookies(cookies).then(resolve, reject);
            this.client.once("webSession", onWebSession);
            this.startLogOn();
        }).finally(() => {
            this.loggingIn = false;
            clearTimeout(timeout);
            this.client.removeListener("webSession", onWebSession);
            this.refuseLogin = undefined;
        });
    }

    private startLogOn(): void {
        if (this.client.steamID) return this.client.webLogOn();
        this.client.logOff();
        this.client.logOn({
            accountName: this.login.accountName,
            password: this.login.password,
            twoFactorCode: SteamTotp.generateAuthCode(this.login.sharedSecret),
        });
    }

    private onLoginRefused(error: Error): never {
        this.forgetSession();
        this.client.logOff();
        this.pause.pauseAfter(error);
        this.logger.error(STEAM_LOG_EVENTS.LOGIN_FAILED, { steamAccount: this.login.accountName }, error);
        throw error instanceof SteamLoginError ? error : new SteamLoginError(error.message);
    }

    private useCookies(cookies: string[]): Promise<void> {
        this.webCookies = [...cookies];
        this.community.setCookies(cookies);
        return this.call.run<void>("setCookies", (resolve, reject) =>
            this.manager.setCookies(cookies, (error) => (error ? reject(error) : resolve())),
        );
    }

    private loadOffer(scope: SteamCallScope, offerId: string): Promise<SteamLibraryOffer> {
        return this.withSession("getOffer", scope, () =>
            this.call.run<SteamLibraryOffer>("getOffer", (resolve, reject) =>
                this.manager.getOffer(offerId, (error, offer) => (error ? reject(error) : resolve(offer))),
            ),
        );
    }

    private onClientError(error: Error): void {
        this.logger.warn(STEAM_LOG_EVENTS.CLIENT_ERROR, { steamAccount: this.login.accountName }, error);
        this.refuseLogin?.(error);
        this.forgetSession();
    }

    private forgetExpiredSession(error: Error): never {
        if (SESSION_ERRORS.test(error.message)) this.forgetSession();
        throw error;
    }

    private forgetSession(): void {
        this.session = undefined;
    }
}
