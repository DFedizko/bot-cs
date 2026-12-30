import type { Container } from "inversify";
import { alertsOf } from "@/__builders__/alerts.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK, COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { RecordListingCommand } from "@/contexts/trade-records/application/record-listing/record-listing.command";
import { TRADE_RECORD_ALERT } from "@/contexts/trade-records/application/trade-record.log-events";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    ACTIVE_TRADES_RECONCILER,
    TRADE_RECORD_EVENTS_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { Trade } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";
import {
    MP7_DEPOSIT_ID,
    MP7_LISTED_AT,
    MP7_PURCHASE_ID,
    MP7_REFERENCE_CENTS,
    MP7_REVERSAL_WINDOW_ENDS_AT,
    MP7_REVERSIBLE_AT,
    MP7_SELLER_CLICKED_SEND_AT,
    mp7Deposit,
} from "../../external/http/csgoempire/__mocks__/trades.mock";
import {
    ACCOUNT_ID,
    MP7_ASSET_ID,
    MP7_EXPECTED_PRICE,
    MP7_NAME,
} from "../../external/http/csgoempire/__mocks__/transactions.mock";
import { mp7Listed, mp7Received, withHistory } from "./__builders__/reconciled-records.builder";

const A_SECOND_MS = 1_000;
const BLOCK_MS = 60_000;
const LISTED = { status: 2, status_message: "Processing", metadata: {} };
const SENDING = { status: 3, status_message: "Sending", metadata: {} };
const CLICKED = { seller_clicked_send_at: MP7_SELLER_CLICKED_SEND_AT / A_SECOND_MS };
const SENT = { status: 5, status_message: "Sent", metadata: CLICKED };
const REVERSIBLE = { status: 13, status_message: "Completed But Reversible" };
const UNACCEPTED = { ...REVERSIBLE, metadata: { ...CLICKED, verified_as_accepted_by_automation: false } };
const CANCELED = { status: 8, status_message: "Canceled", updated_at: "2026-10-24 08:00:00", metadata: {} };
const CANCELED_BY_SUPPORT = { ...CANCELED, metadata: UNACCEPTED.metadata };
const NEW_DEPOSIT_ID = MP7_DEPOSIT_ID + 10;
const NEW_LISTED_AT = Date.parse("2026-10-24T09:00:00Z");
const LISTING_REFERENCE_CENTS = 69;
const NOTHING_SOLD = { saleCents: null, soldAt: null, profitCents: null };
const HISTORY_READ = true;

const listedAgain = (overrides: Partial<Trade> = {}) =>
    mp7Deposit({ ...LISTED, id: NEW_DEPOSIT_ID, created_at: "2026-10-24 09:00:00", ...overrides });
const reconcile = (historyRead = HISTORY_READ) =>
    container.get(ACTIVE_TRADES_RECONCILER).reconcile(ACCOUNT_ID, historyRead);
const eventTypes = async () =>
    (await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).map(({ eventType }) => eventType);
const recordedTimes = async (type: string) => (await eventTypes()).filter((known) => known === type).length;
const passTheBlock = () => {
    const later = Date.now() + BLOCK_MS;
    jest.spyOn(container.get(CLOCK), "now").mockReturnValue(later);
};
const alerts = () => alertsOf(container, TRADE_RECORD_ALERT);
const liveListing = async (at: number) =>
    (await container.getAsync(COMMAND_BUS)).dispatch(
        new RecordListingCommand({
            accountId: ACCOUNT_ID,
            depositId: MP7_DEPOSIT_ID,
            assetId: String(MP7_ASSET_ID),
            marketHashName: MP7_NAME,
            listedCents: MP7_EXPECTED_PRICE,
            listedReferenceCents: MP7_REFERENCE_CENTS,
            at,
        }),
    );

let container: Container;

describe("MissedSalesReconciler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("Missing listings", () => {
        it("Should list the bought item with the time and the prices of its listing", async () => {
            withHistory(container, { deposits: [mp7Deposit({ ...LISTED, updated_at: "2026-10-25 00:00:00" })] });
            await saved(container, mp7Received());

            await reconcile();

            expect(await projectionOf(container)).toMatchObject([
                {
                    status: TradeRecordStatus.LISTED,
                    depositId: MP7_DEPOSIT_ID,
                    assetId: String(MP7_ASSET_ID),
                    listedAt: MP7_LISTED_AT,
                    listedCents: MP7_EXPECTED_PRICE,
                    listedReferenceCents: LISTING_REFERENCE_CENTS,
                },
            ]);
        });

        it.each([MP7_LISTED_AT, MP7_LISTED_AT + A_SECOND_MS])(
            "Should record one listing when the live one, dated %i, comes after the repair",
            async (at) => {
                withHistory(container, { deposits: [mp7Deposit(LISTED)] });
                await saved(container, mp7Received());
                await reconcile();

                await liveListing(at);

                expect(await recordedTimes("trade_record.listed")).toBe(1);
                expect(await recordedTimes("trade_record.relisted")).toBe(0);
            },
        );

        it("Should record nothing when the live listing came first", async () => {
            const history = withHistory(container, { deposits: [mp7Deposit(LISTED)] });
            await saved(container, mp7Listed());
            const recorded = await eventTypes();

            await reconcile();

            expect({ events: await eventTypes(), calls: history.calls }).toEqual({
                events: recorded,
                calls: ["active_trades"],
            });
        });

        it("Should record the old listing's end before the new one of the same item", async () => {
            withHistory(container, { deposits: [mp7Deposit(CANCELED), listedAgain()] });
            await saved(container, mp7Listed());

            await reconcile();

            expect(await projectionOf(container)).toMatchObject([
                { status: TradeRecordStatus.LISTED, depositId: NEW_DEPOSIT_ID, listedAt: NEW_LISTED_AT },
            ]);
            expect(alerts()).toEqual([]);
        });

        it("Should leave a listing older than the one its item already has", async () => {
            withHistory(container, { deposits: [listedAgain({ created_at: "2026-10-20 00:00:00" })] });
            await saved(container, mp7Listed());
            const recorded = await eventTypes();

            await reconcile();

            expect(await eventTypes()).toEqual(recorded);
            expect(alerts()).toEqual([]);
        });

        it("Should wait for the history when it could not be read, as the purchase may be missing too", async () => {
            withHistory(container, { deposits: [mp7Deposit(LISTED)] });

            await reconcile(!HISTORY_READ);

            expect(await projectionOf(container)).toEqual([]);
        });
    });

    describe("Missing steps of a sale", () => {
        it("Should record the sale of a listed item, dated when it was sent", async () => {
            withHistory(container, { deposits: [mp7Deposit(SENT)] });
            await saved(container, mp7Listed());

            await reconcile();

            expect(await projectionOf(container)).toMatchObject([
                {
                    status: TradeRecordStatus.SOLD,
                    soldAt: MP7_SELLER_CLICKED_SEND_AT,
                    saleCents: MP7_EXPECTED_PRICE,
                    saleReferenceCents: null,
                },
            ]);
        });

        it("Should record the listing, the sale, the acceptance and the window it missed in two runs", async () => {
            withHistory(container, { deposits: [mp7Deposit(REVERSIBLE)] });
            await saved(container, mp7Received());

            await reconcile();
            expect(await projectionOf(container)).toMatchObject([{ status: TradeRecordStatus.LISTED, soldAt: null }]);
            await reconcile();

            expect(await projectionOf(container)).toMatchObject([
                {
                    status: TradeRecordStatus.REVERSIBLE,
                    purchaseId: MP7_PURCHASE_ID,
                    listedAt: MP7_LISTED_AT,
                    soldAt: MP7_SELLER_CLICKED_SEND_AT,
                    deliveredAt: MP7_REVERSIBLE_AT,
                    reversalWindowEndsAt: MP7_REVERSAL_WINDOW_ENDS_AT,
                },
            ]);
        });

        it("Should record nothing new, and ask for no sale, when it runs again", async () => {
            const history = withHistory(container, { deposits: [mp7Deposit(REVERSIBLE)] });
            await saved(container, mp7Listed());
            await reconcile();
            const recorded = await eventTypes();
            const asked = history.calls.length;

            await reconcile();

            expect({ events: await eventTypes(), calls: history.calls.slice(asked) }).toEqual({
                events: recorded,
                calls: ["active_trades"],
            });
        });

        it("Should leave a sale whose time is still unknown to the next run", async () => {
            withHistory(container, { deposits: [mp7Deposit(SENDING)] });
            await saved(container, mp7Listed());

            await reconcile();

            expect(await projectionOf(container)).toMatchObject([
                { status: TradeRecordStatus.LISTED, purchaseId: MP7_PURCHASE_ID },
            ]);
        });

        it("Should show no sale when CSGOEmpire completed it and the buyer never accepted", async () => {
            withHistory(container, { deposits: [mp7Deposit(UNACCEPTED)] });
            await saved(container, mp7Listed());

            await reconcile();

            expect(await projectionOf(container)).toMatchObject([
                { ...NOTHING_SOLD, status: TradeRecordStatus.LISTED },
            ]);
        });
    });

    describe("Missing endings", () => {
        it.each([
            ["cancelled before any sale", CANCELED],
            ["cancelled during the sale", { ...CANCELED, metadata: CLICKED }],
            ["cancelled by support because the buyer never accepted", CANCELED_BY_SUPPORT],
        ])("Should make the item ours to sell again when it was %s", async (_, state) => {
            withHistory(container, { deposits: [mp7Deposit(state)] });
            await saved(container, mp7Listed());

            await reconcile();

            expect(await projectionOf(container)).toMatchObject([
                { ...NOTHING_SOLD, status: TradeRecordStatus.TRADABLE },
            ]);
            expect(alerts()).toEqual([]);
        });

        it.each<{ why: string; deposits: Trade[] }>([
            { why: "CSGOEmpire does not know the deposit", deposits: [] },
            { why: "CSGOEmpire still shows it with another status", deposits: [mp7Deposit({ ...LISTED, status: 99 })] },
        ])("Should not end a listing missing from the active trades when $why", async ({ deposits }) => {
            withHistory(container, { deposits });
            await saved(container, mp7Listed());

            await reconcile();

            expect(await projectionOf(container)).toMatchObject([{ status: TradeRecordStatus.LISTED }]);
        });

        it("Should leave a listing whose sale was reversed at an unknown time", async () => {
            withHistory(container, { deposits: [mp7Deposit({ status: 14, metadata: {} })] });
            await saved(container, mp7Listed());

            await reconcile();

            expect(await projectionOf(container)).toMatchObject([{ status: TradeRecordStatus.LISTED }]);
            expect(alerts()).toEqual([]);
        });
    });

    it("Should change nothing when the sale can't be read, and repair it on the next run", async () => {
        withHistory(container, { deposits: [mp7Deposit(CANCELED)], callsBeforeLimit: 1, rateLimitedCalls: 1 });
        await saved(container, mp7Listed());
        const recorded = await eventTypes();
        await expect(reconcile()).rejects.toMatchObject({ httpStatus: HttpStatus.TOO_MANY_REQUESTS });
        expect(await eventTypes()).toEqual(recorded);
        passTheBlock();

        await reconcile();

        expect(await projectionOf(container)).toMatchObject([{ status: TradeRecordStatus.TRADABLE }]);
    });
});
