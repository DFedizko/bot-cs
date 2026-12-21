import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import { CLOCK, DELIVERY_JOURNAL } from "@/contexts/delivery/external/di/delivery.identifiers";
import type { ClockFakeAdapter } from "@/contexts/delivery/external/scheduling/clock.fake-adapter";

const TRADE_ID = 51007;
const ACCOUNT_ID = 303119;
const OFFER_ID = "7712001";
const SCAM_OFFER_ID = "7712002";
const RECEIVED = "delivery.received";
const MAX_WAIT_PASSED = "max_wait_passed";
const CHECK_INTERVAL_MS = 45_000;
const WRONG_ITEM = "wrong_item";

const finished = (container: Container) => logged(container).entriesOf(DELIVERY_LOG_EVENTS.FINISHED);
const clockOf = (container: Container) => container.get(CLOCK) as ClockFakeAdapter;

let container: Container;

beforeEach(() => {
    container = testContainer();
});

describe("DeliveryJournalLoggingAdapter", () => {
    it("Should log one wide event when the delivery ends, with what every check saw", () => {
        const journal = container.get(DELIVERY_JOURNAL);
        journal.started(TRADE_ID);
        journal.checked(TRADE_ID, [{ offerId: SCAM_OFFER_ID, accepted: false, reasons: [WRONG_ITEM] }]);
        journal.rateLimited(TRADE_ID);
        journal.checkFailed(TRADE_ID);
        clockOf(container).advance(CHECK_INTERVAL_MS);
        journal.checked(TRADE_ID, [
            { offerId: SCAM_OFFER_ID, accepted: false, reasons: [WRONG_ITEM] },
            { offerId: OFFER_ID, accepted: true, reasons: [] },
        ]);
        journal.accepted(TRADE_ID, OFFER_ID);
        clockOf(container).advance(CHECK_INTERVAL_MS);

        journal.ended(TRADE_ID, ACCOUNT_ID, RECEIVED);

        expect(finished(container)).toEqual([
            {
                level: "info",
                event: DELIVERY_LOG_EVENTS.FINISHED,
                fields: {
                    tradeId: TRADE_ID,
                    accountId: ACCOUNT_ID,
                    outcome: RECEIVED,
                    checks: 2,
                    offersSeen: 2,
                    acceptedOfferId: OFFER_ID,
                    rejectionReasons: { [WRONG_ITEM]: 2 },
                    failedChecks: 1,
                    rateLimits: 1,
                    timeToAcceptMs: CHECK_INTERVAL_MS,
                    durationMs: CHECK_INTERVAL_MS * 2,
                },
            },
        ]);
    });

    it("Should log a delivery that ended without an accepted offer at warn", () => {
        const journal = container.get(DELIVERY_JOURNAL);
        journal.started(TRADE_ID);

        journal.ended(TRADE_ID, ACCOUNT_ID, MAX_WAIT_PASSED);

        expect(finished(container)).toEqual([
            expect.objectContaining({
                level: "warn",
                fields: expect.objectContaining({ outcome: MAX_WAIT_PASSED, checks: 0, offersSeen: 0 }),
            }),
        ]);
    });

    it("Should forget a delivery once it ended", () => {
        const journal = container.get(DELIVERY_JOURNAL);
        journal.started(TRADE_ID);
        journal.checked(TRADE_ID, [{ offerId: OFFER_ID, accepted: true, reasons: [] }]);
        journal.ended(TRADE_ID, ACCOUNT_ID, RECEIVED);
        journal.started(TRADE_ID);

        journal.ended(TRADE_ID, ACCOUNT_ID, RECEIVED);

        expect(finished(container)[1].fields).toMatchObject({ checks: 0, offersSeen: 0 });
    });
});
