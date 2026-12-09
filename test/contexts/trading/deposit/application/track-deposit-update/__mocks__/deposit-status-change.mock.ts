import type { DepositStatusChange } from "@/contexts/trading/deposit/application/track-deposit-update/deposit-status-change";
import { DEPOSITOR_ACCOUNT_ID } from "../../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import {
    BUYER_TRADE_URL,
    DEPOSIT_ID,
    DEPOSIT_VALUE,
} from "../../../external/http/csgoempire/__mocks__/active-trades.mock";

export const REPORTED_AT = Date.parse("2026-12-02T14:46:24Z");

export const statusChange = (overrides: Partial<DepositStatusChange> = {}): DepositStatusChange => ({
    accountId: DEPOSITOR_ACCOUNT_ID,
    depositId: DEPOSIT_ID,
    status: 3,
    statusMessage: "Sending",
    coinValue: DEPOSIT_VALUE,
    reportedAt: REPORTED_AT,
    raw: { id: DEPOSIT_ID, status: 3, metadata: { trade_url: BUYER_TRADE_URL } },
    ...overrides,
});

export const creditedChangeFromDocs = (overrides: Partial<DepositStatusChange> = {}) =>
    statusChange({ status: 10, statusMessage: "Credited", ...overrides });
