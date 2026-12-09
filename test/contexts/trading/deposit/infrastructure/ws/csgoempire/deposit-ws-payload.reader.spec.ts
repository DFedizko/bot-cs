import { DepositWsPayloadReader } from "@/contexts/trading/deposit/infrastructure/ws/csgoempire/deposit-ws-payload.reader";
import { DEPOSITOR_ACCOUNT_ID } from "../../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import {
    DEPOSIT_ASSET_ID,
    DEPOSIT_ID,
    DEPOSIT_MARKET_NAME,
    DEPOSIT_VALUE,
} from "../../../external/http/csgoempire/__mocks__/active-trades.mock";
import {
    acceptedUpdate,
    confirmingUpdate,
    listedUpdate,
    PROTECTION_END_AT,
    sellerClickedSendUpdate,
    sendingUpdate,
    sentUpdate,
    tradeStatusEvent,
    withdrawalUpdate,
} from "../../../external/ws/csgoempire/__mocks__/deposit-trade-status.mock";
import {
    depositFailedFromDocs,
    FAILED_ERROR_KEY,
    FAILED_ITEM_ID,
} from "../../../external/ws/csgoempire/__mocks__/deposit-failed.from-docs.mock";

const MS_PER_SECOND = 1000;
const LISTED_UPDATED_AT = "2025-02-24T13:43:44Z";
const CAPTURED_FLOW = [
    { update: listedUpdate(), status: 2 },
    { update: confirmingUpdate(), status: 4 },
    { update: sendingUpdate(), status: 3 },
    { update: sellerClickedSendUpdate(), status: undefined },
    { update: sentUpdate(), status: 5 },
    { update: acceptedUpdate(), status: 13 },
];

describe("DepositWsPayloadReader", () => {
    it.each(CAPTURED_FLOW)("Should read the captured deposit with status $status", ({ update, status }) => {
        const [change] = DepositWsPayloadReader.changesOf(DEPOSITOR_ACCOUNT_ID, tradeStatusEvent(update));

        expect(change).toMatchObject({
            accountId: DEPOSITOR_ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            status,
            coinValue: DEPOSIT_VALUE,
        });
    });

    it("Should read the listed item's asset id and market name", () => {
        const [change] = DepositWsPayloadReader.changesOf(DEPOSITOR_ACCOUNT_ID, tradeStatusEvent(listedUpdate()));

        expect(change).toMatchObject({ assetId: String(DEPOSIT_ASSET_ID), marketName: DEPOSIT_MARKET_NAME });
    });

    it("Should read when the reversal window of a reversible deposit ends, in milliseconds", () => {
        const [change] = DepositWsPayloadReader.changesOf(DEPOSITOR_ACCOUNT_ID, tradeStatusEvent(acceptedUpdate()));

        expect(change.reversalWindowEndsAt).toBe(PROTECTION_END_AT * MS_PER_SECOND);
    });

    it("Should read when CSGOEmpire last changed the deposit, as UTC milliseconds", () => {
        const [change] = DepositWsPayloadReader.changesOf(DEPOSITOR_ACCOUNT_ID, tradeStatusEvent(listedUpdate()));

        expect(change.reportedAt).toBe(Date.parse(LISTED_UPDATED_AT));
    });

    it("Should leave the reversal window end unknown when CSGOEmpire sent none", () => {
        const [change] = DepositWsPayloadReader.changesOf(DEPOSITOR_ACCOUNT_ID, tradeStatusEvent(listedUpdate()));

        expect(change.reversalWindowEndsAt).toBeUndefined();
    });

    it("Should skip the withdrawals", () => {
        const changes = DepositWsPayloadReader.changesOf(DEPOSITOR_ACCOUNT_ID, tradeStatusEvent(withdrawalUpdate()));

        expect(changes).toEqual([]);
    });

    it("Should read a single update sent outside an array", () => {
        const changes = DepositWsPayloadReader.changesOf(DEPOSITOR_ACCOUNT_ID, sendingUpdate());

        expect(changes).toHaveLength(1);
    });

    it("Should read the failed deposit from the docs", () => {
        const failures = DepositWsPayloadReader.failuresOf(depositFailedFromDocs());

        expect(failures).toEqual([{ itemId: FAILED_ITEM_ID, errorKey: FAILED_ERROR_KEY, message: expect.any(String) }]);
    });

    it("Should read nothing from a malformed failure", () => {
        const failures = DepositWsPayloadReader.failuresOf([{ response: null }]);

        expect(failures).toEqual([{ itemId: undefined, errorKey: undefined, message: undefined }]);
    });
});
