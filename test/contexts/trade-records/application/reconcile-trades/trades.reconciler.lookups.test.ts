import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_FAILED_EVENTS_DAO,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordPurchaseCommand } from "@/contexts/trade-records/application/record-purchase/record-purchase.command";
import { projectionOf } from "../__builders__/saved-trade-record.builder";
import {
    auctionWin,
    fixedPricePurchase,
    sentWithdrawal,
    settledWin,
    WON_ABOVE_REFERENCE_BPS,
    WON_AT,
    WON_CENTS,
    WON_DEPOSIT_ID,
    WON_PURCHASE_ID,
    wonWithdrawal,
} from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import { ACCOUNT_ID, MP7_NAME } from "../../external/http/csgoempire/__mocks__/transactions.mock";
import type { CsgTradeHistoryScenario } from "../../external/http/csgoempire/csg-trade-history.http.fake-adapter";
import { withHistory } from "./__builders__/reconciled-records.builder";

const DAY_MS = 86_400_000;
const FAILED_ATTEMPTS = 6;
const HISTORY_READ = "transactions:1";
const PURCHASE_LOOKUP = `withdrawal:${WON_DEPOSIT_ID}`;

const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);

const recordedEvents = () => container.get(TRADE_RECORD_EVENTS_DAO).readAll();

const secondRunCalls = async (scenario: CsgTradeHistoryScenario): Promise<string[]> => {
    const history = withHistory(container, scenario);
    await reconcile();
    const before = history.calls.length;
    await reconcile();
    return history.calls.slice(before);
};

const failedBotPurchase = () => {
    const purchase = new RecordPurchaseCommand({
        accountId: ACCOUNT_ID,
        purchaseId: WON_PURCHASE_ID,
        depositId: WON_DEPOSIT_ID,
        marketHashName: MP7_NAME,
        purchaseCents: WON_CENTS,
        purchaseReferenceCents: null,
        wearFloat: null,
        itemDetails: itemDetails(),
        at: WON_AT,
    });
    return {
        eventName: "purchase_confirmed",
        payload: JSON.stringify(purchase),
        error: "database is locked",
        attempts: FAILED_ATTEMPTS,
        firstFailedAt: WON_AT,
        lastFailedAt: WON_AT,
    };
};

let container: Container;

describe("TradesReconciler purchase lookups", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(WON_AT + DAY_MS);
    });

    it.each([
        { purchase: "an auction win", transaction: auctionWin() },
        { purchase: "a purchase without a percentage", transaction: fixedPricePurchase() },
    ])("Should not look up again $purchase it recorded in full", async ({ transaction }) => {
        const calls = await secondRunCalls({ transactions: [transaction], withdrawals: [wonWithdrawal()] });

        expect(calls).toEqual([HISTORY_READ]);
    });

    it("Should add nothing when a recorded purchase settles", async () => {
        const history = withHistory(container, { transactions: [auctionWin()], withdrawals: [wonWithdrawal()] });
        await reconcile();
        const recorded = await recordedEvents();
        history.replaceWith(settledWin());

        await reconcile();

        expect(await recordedEvents()).toEqual(recorded);
    });

    it("Should add nothing after a restart, looking the purchase up once", async () => {
        const scenario = { transactions: [auctionWin()], withdrawals: [wonWithdrawal()] };
        withHistory(container, scenario);
        await reconcile();
        const recorded = await recordedEvents();
        const database = container.get(DATABASE);
        container = testContainer();
        container.rebind(DATABASE).toConstantValue(database);
        const history = withHistory(container, scenario);

        await reconcile();

        expect({ events: await recordedEvents(), calls: history.calls }).toEqual({
            events: recorded,
            calls: [HISTORY_READ, PURCHASE_LOOKUP],
        });
    });

    it("Should look up again a purchase whose item has not arrived", async () => {
        const calls = await secondRunCalls({ transactions: [auctionWin()], withdrawals: [sentWithdrawal()] });

        expect(calls).toEqual([HISTORY_READ, PURCHASE_LOOKUP]);
    });

    it("Should not look up again a purchase whose bot fact waits to be replayed", async () => {
        await container.get(TRADE_RECORD_FAILED_EVENTS_DAO).record(failedBotPurchase());

        const calls = await secondRunCalls({ transactions: [auctionWin()], withdrawals: [wonWithdrawal()] });

        expect(calls).toEqual([HISTORY_READ]);
    });

    it("Should record a percentage CSGOEmpire reports later, without another lookup", async () => {
        const first = { transactions: [fixedPricePurchase()], withdrawals: [wonWithdrawal()] };
        const history = withHistory(container, first);
        await reconcile();
        history.append(auctionWin());

        await reconcile();

        const [row] = await projectionOf(container);
        const lookups = history.calls.filter((call) => call === PURCHASE_LOOKUP);
        expect({ bps: row.purchaseAboveReferenceBps, lookups }).toEqual({
            bps: WON_ABOVE_REFERENCE_BPS,
            lookups: [PURCHASE_LOOKUP],
        });
    });
});
