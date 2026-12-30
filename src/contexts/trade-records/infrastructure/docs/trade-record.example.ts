import type { TradeRecordDto } from "../../application/trade-record.dto";
import type { TradeRecordStep } from "../../application/get-trade-record/get-trade-record.response";
import { TradeRecordOrigin } from "../../domain/trade-record/trade-record-origin";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import { TradeRecordOpenedEvent } from "../../domain/trade-record/events/trade-record-opened.event";
import { TradeRecordItemDescribedEvent } from "../../domain/trade-record/events/trade-record-item-described.event";
import { TradeRecordCreditedEvent } from "../../domain/trade-record/events/trade-record-credited.event";
import { ITEM_DETAILS_EXAMPLE } from "./item-details.example";
import { ITEM_INSPECTION_EXAMPLE } from "./item-inspection.example";

const PURCHASE_ID = 90000002;
const CREDITED_CENTS = 326;
const CREDITED_AT = "2026-10-30T10:44:30.000Z";

export const TRADE_RECORD_EXAMPLE = {
    id: "019ae0f4-7a4c-7123-8abc-3f6d2b1e9c40",
    accountId: 9000001,
    marketHashName: "StatTrak™ MP7 | Armor Core (Field-Tested)",
    wearFloat: 0.37012344598770142,
    ...ITEM_DETAILS_EXAMPLE,
    ...ITEM_INSPECTION_EXAMPLE,
    rarePatterns: [],
    origin: TradeRecordOrigin.MANUAL,
    status: TradeRecordStatus.CREDITED,
    purchaseId: PURCHASE_ID,
    depositId: 900000001,
    assetId: "90000000101",
    purchaseCents: 44,
    purchaseReferenceCents: 47,
    aboveReferenceBps: -373,
    listedCents: CREDITED_CENTS,
    listedReferenceCents: 318,
    saleCents: CREDITED_CENTS,
    saleReferenceCents: 331,
    creditedCents: CREDITED_CENTS,
    profitCents: 282,
    returnBps: 64091,
    cycleTimeMs: 50853773000,
    dailyReturnPpm: 3408,
    annualizedReturnPpm: 2461857,
    boughtAt: "2025-03-20T20:41:37.000Z",
    receivedAt: "2025-03-20T20:46:35.000Z",
    tradeLockEndsAt: null,
    listedAt: "2026-10-23T10:17:48.000Z",
    soldAt: "2026-10-23T10:18:50.000Z",
    deliveredAt: "2026-10-23T10:24:13.000Z",
    reversalWindowEndsAt: "2026-10-30T10:47:49.000Z",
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

export const DESCRIBED_STEP_EXAMPLE = {
    version: 2,
    event: TradeRecordItemDescribedEvent.EVENT_NAME,
    at: TRADE_RECORD_EXAMPLE.boughtAt,
    recordedAt: OPENED_STEP_EXAMPLE.recordedAt,
    factKey: `purchase:${PURCHASE_ID}:described`,
    details: ITEM_DETAILS_EXAMPLE,
} satisfies TradeRecordStep;

export const CREDITED_STEP_EXAMPLE = {
    version: 9,
    event: TradeRecordCreditedEvent.EVENT_NAME,
    at: CREDITED_AT,
    recordedAt: "2026-12-10T09:00:01.000Z",
    factKey: `deposit:${TRADE_RECORD_EXAMPLE.depositId}:credited`,
    details: { creditedCents: CREDITED_CENTS },
} satisfies TradeRecordStep;
