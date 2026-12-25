import type { LogFields } from "@/packages/application/logger";
import type { SteamCallContext } from "../../infrastructure/steam/steam-call-context";
import type { SteamAcceptStatus } from "../../infrastructure/steam/steam-trade-offer";
import type { SteamOfferSent } from "../../infrastructure/steam/steam-offer-sender";

export type SteamCallScope = { isSingleTry?: boolean; context?: SteamCallContext; tradeOfferId?: string };

export const NO_SUMMARY = (): LogFields => ({});

export const describeCall = (step: string, steamAccount: string, scope: SteamCallScope): LogFields => ({
    step,
    steamAccount,
    ...(scope.context && { tradeId: scope.context.tradeId }),
    ...(scope.tradeOfferId !== undefined && { tradeOfferId: scope.tradeOfferId }),
});

export const summarizeSent = (sent: SteamOfferSent): LogFields => ({ tradeOfferId: sent.id, status: sent.status });

export const summarizeStatus = (status: SteamAcceptStatus): LogFields => ({ status });
