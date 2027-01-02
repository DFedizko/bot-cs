import { EventEmitter } from "node:events";
import {
    LOG_CONTEXT,
    LOGGER,
    OBSERVABILITY_PROBE,
    PROCESS_EVENTS,
    STOPWATCH,
    TERMINAL,
} from "@/packages/external/di/packages.identifiers";
import { AUTHENTICATOR } from "@/packages/external/auth/auth.identifiers";
import { AuthenticatorFakeAdapter } from "@/packages/external/auth/authenticator.fake-adapter";
import { TerminalFakeAdapter } from "@/packages/external/terminal/terminal.fake-adapter";
import { ObservabilityProbeFakeAdapter } from "@/packages/external/observability/observability-probe.fake-adapter";
import { StopwatchFakeAdapter } from "@/packages/external/clock/stopwatch.fake-adapter";
import { silentLogs } from "./silent-logs.builder";
import { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";
import type { Container } from "inversify";
import { CSG_WS_CLIENT, SOCKET_METADATA_HTTP } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import {
    ANNOUNCEMENT_TIMER,
    BIDDING_CLOCK,
    BIDDING_TIMER,
    CSGOEMPIRE_AUCTION_HTTP,
    CSGOEMPIRE_TRADE_HTTP,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ClockFakeAdapter as PackagesClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { SocketMetadataHttpFakeAdapter } from "@/contexts/trading/shared/external/csgoempire/http/socket-metadata.http.fake-adapter";
import { CsgWsClientFakeAdapter } from "@/contexts/trading/shared/external/csgoempire/csg-ws-client.fake-adapter";
import { CsgoempireAuctionHttpFakeAdapter } from "@/contexts/trading/bidding/external/http/csgoempire/csgoempire-auction.http.fake-adapter";
import { CsgoempireTradeHttpFakeAdapter } from "@/contexts/trading/bidding/external/http/csgoempire/csgoempire-trade.http.fake-adapter";
import {
    CLOCK,
    CSG_DELIVERY_HTTP,
    CSG_TRADE_TRACKING_HTTP,
    RENEWAL_TIMER,
    SCHEDULER,
    STEAM_SESSIONS,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { SchedulerFakeAdapter } from "@/contexts/delivery/external/scheduling/scheduler.fake-adapter";
import { ClockFakeAdapter } from "@/contexts/delivery/external/scheduling/clock.fake-adapter";
import { SteamSessionsFakeAdapter } from "@/contexts/delivery/external/steam/steam-sessions.fake-adapter";
import { CsgDeliveryHttpFakeAdapter } from "@/contexts/delivery/external/http/csgoempire/csg-delivery.http.fake-adapter";
import { CsgTradeTrackingHttpFakeAdapter } from "@/contexts/delivery/external/http/csgoempire/csg-trade-tracking.http.fake-adapter";
import { RenewalTimerFakeAdapter } from "@/contexts/delivery/external/scheduling/renewal-timer.fake-adapter";

import {
    CSG_DEPOSIT_HTTP,
    DEPOSIT_TIMER,
    RAW_CSG_EVENTS_SINK,
    RETRY_DELAY,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { RawCsgEventsSinkFakeAdapter } from "@/contexts/trading/deposit/external/capture/raw-csg-events.sink.fake-adapter";
import { ACTIVITY_CATALOG_TIMER } from "@/contexts/activity/external/di/activity.identifiers";
import { BYMYKEL_CATALOG_HTTP } from "@/contexts/catalog/external/di/catalog.identifiers";
import { ByMykelCatalogHttpFakeAdapter } from "@/contexts/catalog/external/http/bymykel/bymykel-catalog.http.fake-adapter";
import {
    CSG_TRADE_HISTORY_HTTP,
    TRADE_HISTORY_PACE_TIMER,
    TRADE_RECONCILIATION_TIMER,
    TRADE_RECORD_TIMER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { CsgTradeHistoryHttpFakeAdapter } from "@/contexts/trade-records/external/http/csgoempire/csg-trade-history.http.fake-adapter";
import { TimerFakeAdapter as TradeRecordTimerFakeAdapter } from "@/packages/external/scheduling/timer.fake-adapter";
import { CsgDepositHttpFakeAdapter } from "@/contexts/trading/deposit/external/http/csgoempire/csg-deposit.http.fake-adapter";
import { RetryDelayFakeAdapter } from "@/contexts/trading/deposit/external/scheduling/retry-delay.fake-adapter";
import { TimerFakeAdapter } from "@/contexts/trading/deposit/external/scheduling/timer.fake-adapter";

const FAKE_WS_URL = "ws://localhost";

export const fakeExternals = (container: Container): Container => {
    silentLogs(container);
    const clock = new ClockFakeAdapter();
    container.rebind(LOGGER).toConstantValue(new LoggerInMemory(container.get(LOG_CONTEXT)));
    container.rebind(STOPWATCH).toConstantValue(new StopwatchFakeAdapter());
    container.rebind(ANNOUNCEMENT_TIMER).toConstantValue(new HeldTimerFakeAdapter());
    container.rebind(BIDDING_TIMER).toConstantValue(new HeldTimerFakeAdapter());
    container.rebind(BIDDING_CLOCK).toConstantValue(new PackagesClockFakeAdapter());
    container.rebind(SOCKET_METADATA_HTTP).toConstantValue(new SocketMetadataHttpFakeAdapter());
    container.rebind(CSG_WS_CLIENT).toConstantValue(new CsgWsClientFakeAdapter(FAKE_WS_URL, { autoConnect: false }));
    container.rebind(CSGOEMPIRE_AUCTION_HTTP).toConstantValue(new CsgoempireAuctionHttpFakeAdapter());
    container.rebind(CSGOEMPIRE_TRADE_HTTP).toConstantValue(new CsgoempireTradeHttpFakeAdapter());
    container.rebind(STEAM_SESSIONS).toConstantValue(new SteamSessionsFakeAdapter());
    container.rebind(CSG_DELIVERY_HTTP).toConstantValue(new CsgDeliveryHttpFakeAdapter());
    container.rebind(SCHEDULER).toConstantValue(new SchedulerFakeAdapter());
    container.rebind(CLOCK).toConstantValue(clock);
    container.rebind(CSG_TRADE_TRACKING_HTTP).toConstantValue(new CsgTradeTrackingHttpFakeAdapter(clock));
    container.rebind(RENEWAL_TIMER).toConstantValue(new RenewalTimerFakeAdapter());
    container.rebind(BYMYKEL_CATALOG_HTTP).toConstantValue(new ByMykelCatalogHttpFakeAdapter());
    container.rebind(ACTIVITY_CATALOG_TIMER).toConstantValue(new HeldTimerFakeAdapter());
    container.rebind(CSG_DEPOSIT_HTTP).toConstantValue(new CsgDepositHttpFakeAdapter());
    container.rebind(RETRY_DELAY).toConstantValue(new RetryDelayFakeAdapter());
    container.rebind(DEPOSIT_TIMER).toConstantValue(new TimerFakeAdapter());
    container.rebind(RAW_CSG_EVENTS_SINK).toConstantValue(new RawCsgEventsSinkFakeAdapter());
    container.rebind(TRADE_RECORD_TIMER).toConstantValue(new TradeRecordTimerFakeAdapter());
    container.rebind(TRADE_HISTORY_PACE_TIMER).toConstantValue(new TradeRecordTimerFakeAdapter());
    container.rebind(TRADE_RECONCILIATION_TIMER).toConstantValue(new HeldTimerFakeAdapter());
    container.rebind(CSG_TRADE_HISTORY_HTTP).toConstantValue(new CsgTradeHistoryHttpFakeAdapter());
    container.rebind(TERMINAL).toConstantValue(new TerminalFakeAdapter());
    container.rebind(OBSERVABILITY_PROBE).toConstantValue(new ObservabilityProbeFakeAdapter());
    container.rebind(AUTHENTICATOR).toConstantValue(new AuthenticatorFakeAdapter());
    container.rebind(PROCESS_EVENTS).toConstantValue(new EventEmitter());
    return container;
};
