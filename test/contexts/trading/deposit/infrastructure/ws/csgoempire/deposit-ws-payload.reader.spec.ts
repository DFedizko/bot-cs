import { DepositWsPayloadReader } from "@/contexts/trading/deposit/infrastructure/ws/csgoempire/deposit-ws-payload.reader";
import { DEPOSITOR_ACCOUNT_ID } from "../../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID, DEPOSIT_VALUE } from "../../../external/http/csgoempire/__mocks__/active-trades.mock";
import {
    acceptedUpdate,
    confirmingUpdate,
    listedUpdate,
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
