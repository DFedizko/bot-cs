import type { ContainerModuleLoadOptions, ResolutionContext } from "inversify";
import { COMMAND_BUS, COMMAND_HANDLER, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import { CSGOEMPIRE_HTTP_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import type { SteamCredentials } from "../../application/steam-credentials";
import type { TradeTrackingGateway } from "../../application/renew-trade-tracking/trade-tracking.gateway";
import type { TrackingTokenGateway } from "../../application/renew-trade-tracking/tracking-token.gateway";
import type { TradeTrackingRenewals } from "../../application/renew-trade-tracking/trade-tracking-renewals";
import type { RenewalClock } from "../../application/renew-trade-tracking/renewal-clock";
import { RenewTradeTrackingCommandHandler } from "../../application/renew-trade-tracking/renew-trade-tracking.command-handler";
import type { SteamSessions } from "../../infrastructure/steam/steam-sessions";
import type { Command } from "@/packages/building-blocks/command";
import { SteamTrackingTokenAdapter } from "../../infrastructure/gateways/steam-tracking-token.adapter";
import { TradeTrackingRenewalsTimerAdapter } from "../../infrastructure/trade-tracking/trade-tracking-renewals.timer-adapter";
import { TradeTrackingStartupController } from "../../infrastructure/controllers/trade-tracking.startup-controller";
import { CsgTradeTrackingHttpAdapter } from "../http/csgoempire/csg-trade-tracking.http.adapter";
import { RenewalTimerTimeoutAdapter } from "../scheduling/renewal-timer.timeout-adapter";
import {
    CLOCK,
    CSG_TRADE_TRACKING_HTTP,
    RENEW_TRACKING_HANDLER,
    RENEWAL_CLOCK,
    RENEWAL_TIMER,
    STEAM_CREDENTIALS,
    STEAM_SESSIONS,
    TRACKING_RENEWALS,
    TRACKING_STARTUP,
    TRACKING_TOKENS,
    TRADE_TRACKING,
} from "./delivery.identifiers";

const MINUTE_MS = 60_000;
const RENEWAL_BACKOFF = { firstRetryMs: MINUTE_MS, maxRetryMs: 30 * MINUTE_MS };

export class DeliveryTradeTrackingBindings {
    static bindAll(options: ContainerModuleLoadOptions): void {
        DeliveryTradeTrackingBindings.bindExternals(options);
        DeliveryTradeTrackingBindings.bindRenewal(options);
        options.bind(COMMAND_HANDLER).toService(RENEW_TRACKING_HANDLER);
    }

    private static bindExternals({ bind }: ContainerModuleLoadOptions): void {
        bind(CSG_TRADE_TRACKING_HTTP)
            .toResolvedValue((client: HttpClient) => new CsgTradeTrackingHttpAdapter(client), [CSGOEMPIRE_HTTP_CLIENT])
            .inSingletonScope();
        bind(RENEWAL_TIMER)
            .toResolvedValue(() => new RenewalTimerTimeoutAdapter())
            .inSingletonScope();
        bind(TRACKING_TOKENS)
            .toResolvedValue(
                (sessions: SteamSessions, credentials: SteamCredentials) =>
                    new SteamTrackingTokenAdapter(sessions, credentials),
                [STEAM_SESSIONS, STEAM_CREDENTIALS],
            )
            .inSingletonScope();
        bind(RENEWAL_CLOCK).toService(CLOCK);
    }

    private static bindRenewal({ bind }: ContainerModuleLoadOptions): void {
        bind(TRACKING_RENEWALS).toDynamicValue(DeliveryTradeTrackingBindings.createRenewals).inSingletonScope();
        bind(RENEW_TRACKING_HANDLER)
            .toResolvedValue(DeliveryTradeTrackingBindings.createHandler, [
                TRADE_TRACKING,
                TRACKING_TOKENS,
                TRACKING_RENEWALS,
                RENEWAL_CLOCK,
                LOGGER,
            ])
            .inSingletonScope();
        bind(TRACKING_STARTUP)
            .toResolvedValue(
                (commandBus: CommandBus, logger: Logger) => new TradeTrackingStartupController(commandBus, logger),
                [COMMAND_BUS, LOGGER],
            )
            .inSingletonScope();
    }

    private static createRenewals(context: ResolutionContext): TradeTrackingRenewalsTimerAdapter {
        const runtime = {
            dispatch: (command: Command) => context.get(COMMAND_BUS).dispatch(command),
            clock: context.get(CLOCK),
            logger: context.get(LOGGER),
        };
        return new TradeTrackingRenewalsTimerAdapter(context.get(RENEWAL_TIMER), runtime, RENEWAL_BACKOFF);
    }

    private static createHandler(
        tracking: TradeTrackingGateway,
        tokens: TrackingTokenGateway,
        renewals: TradeTrackingRenewals,
        clock: RenewalClock,
        logger: Logger,
    ): RenewTradeTrackingCommandHandler {
        return new RenewTradeTrackingCommandHandler({ tracking, tokens, renewals, clock }, logger);
    }
}
