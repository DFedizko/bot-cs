import type { TradeRecordDto } from "../../application/trade-record.dto";
import type { TradeRecordStep } from "../../application/get-trade-record/get-trade-record.response";
import { TradeRecordOrigin } from "../../domain/trade-record/trade-record-origin";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import { TradeRecordOpenedEvent } from "../../domain/trade-record/events/trade-record-opened.event";
import { TradeRecordCreditedEvent } from "../../domain/trade-record/events/trade-record-credited.event";

const PURCHASE_ID = 27000001;
const CREDITED_CENTS = 326;
const CREDITED_AT = "2026-12-09T15:06:41.069Z";

export const TRADE_RECORD_EXAMPLE = {
    id: "019ae0f4-7a4c-7123-8abc-3f6d2b1e9c40",
    accountId: 4800001,
    marketHashName: "StatTrak™ MP7 | Armor Core (Field-Tested)",
    wearFloat: 0.37,
    origin: TradeRecordOrigin.MANUAL,
    status: TradeRecordStatus.CREDITED,
    purchaseId: PURCHASE_ID,
    depositId: 370000840,
    assetId: "43000000102",
    purchaseCents: 44,
    recommendedCents: 47,
    aboveRecommendedBps: -373,
    listedCents: CREDITED_CENTS,
    saleCents: CREDITED_CENTS,
    creditedCents: CREDITED_CENTS,
    profitCents: 282,
    returnBps: 64091,
    cycleTimeMs: 50853772766,
    dailyReturnPpm: 3408,
    annualizedReturnPpm: 2461857,
    boughtAt: "2025-04-30T01:03:48.303Z",
    receivedAt: "2025-04-30T01:08:46.000Z",
    tradeLockEndsAt: null,
    listedAt: "2026-12-02T14:39:59.000Z",
    soldAt: "2026-12-02T14:41:01.000Z",
    deliveredAt: "2026-12-02T14:46:24.000Z",
    reversalWindowEndsAt: "2026-12-09T15:10:00.000Z",
    creditedAt: CREDITED_AT,
    notes: "Bought by hand before the bot ran",
} satisfies TradeRecordDto;

export const TRADE_RECORD_ID_EXAMPLE = TRADE_RECORD_EXAMPLE.id;

export const OPENED_STEP_EXAMPLE = {
    version: 1,
    event: TradeRecordOpenedEvent.EVENT_NAME,
    at: TRADE_RECORD_EXAMPLE.boughtAt,
    recordedAt: "2026-12-10T09:00:00.000Z",
    factKey: `purchase:${PURCHASE_ID}:opened`,
    details: {
        accountId: TRADE_RECORD_EXAMPLE.accountId,
        marketHashName: TRADE_RECORD_EXAMPLE.marketHashName,
        origin: TradeRecordOrigin.MANUAL,
        purchaseCents: TRADE_RECORD_EXAMPLE.purchaseCents,
    },
} satisfies TradeRecordStep;

export const CREDITED_STEP_EXAMPLE = {
    version: 9,
    event: TradeRecordCreditedEvent.EVENT_NAME,
    at: CREDITED_AT,
    recordedAt: "2026-12-10T09:00:01.000Z",
    factKey: `deposit:${TRADE_RECORD_EXAMPLE.depositId}:credited`,
    details: { creditedCents: CREDITED_CENTS },
} satisfies TradeRecordStep;
