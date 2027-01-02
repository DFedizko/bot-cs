import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { fullItemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { TRADE_STEPS_READER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import {
    cancelledTrade,
    creditedWithoutCost,
    openTrade,
} from "../../application/__builders__/dashboard-trades.builder";
import { creditedTrade, savedLedger } from "../../application/__builders__/trade-ledger.builder";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    CREDITED_AT,
    fact,
    MARKET_HASH_NAME,
    REVERSAL_WINDOW_ENDS_AT,
    WEAR_FLOAT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";

const MANY = 50;
const COST = 1_000;
const CREDITED = 1_200;
const CANCELLED_ID = 3;
const OTHER_ACCOUNT = 404;

let container: Container;

const listLatest = (limit = MANY) => container.get(TRADE_STEPS_READER).listLatest(ACCOUNT_ID, limit);

describe("TradeStepsReaderDrizzle", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should tell every step of a trade, oldest first", async () => {
        await savedLedger(container, [creditedTrade({ purchaseId: 1, purchaseCents: COST, creditedCents: CREDITED })]);

        const steps = await listLatest();

        expect(steps.map(({ step }) => step)).toEqual(["bought", "received", "listed", "sold", "held", "credited"]);
        expect(steps.at(0)).toEqual({
            key: "purchase:1:opened",
            step: "bought",
            at: BOUGHT_AT,
            accountId: ACCOUNT_ID,
            marketHashName: MARKET_HASH_NAME,
            purchaseId: 1,
            depositId: null,
            priceCents: COST,
            profitCents: null,
            until: null,
            wearFloat: WEAR_FLOAT,
            fadePercentage: null,
            bluePercentage: null,
            stickers: null,
        });
        expect(steps.at(-2)).toMatchObject({ until: REVERSAL_WINDOW_ENDS_AT });
        expect(steps.at(-1)).toMatchObject({
            key: "deposit:1:credited",
            depositId: 1,
            priceCents: CREDITED,
            profitCents: CREDITED - COST,
        });
    });

    it("Should tell with each step what makes the item special", async () => {
        const record = creditedTrade({ purchaseId: 1, creditedCents: CREDITED });
        record.describeItem(fact("purchase:1:described"), fullItemDetails());
        await savedLedger(container, [record]);
        const { fadePercentage, bluePercentage, stickers } = fullItemDetails();

        const steps = await listLatest(1);

        expect(steps).toMatchObject([{ step: "credited", fadePercentage, bluePercentage, stickers }]);
    });

    it("Should tell only the latest steps when there are more than asked", async () => {
        await savedLedger(container, [creditedTrade({ purchaseId: 1, creditedCents: CREDITED })]);

        const steps = await listLatest(1);

        expect(steps).toMatchObject([{ step: "credited", at: CREDITED_AT }]);
    });

    it("Should tell nothing about another account, nor a purchase the bot never made", async () => {
        await savedLedger(container, [
            openTrade(1, COST, OTHER_ACCOUNT),
            creditedWithoutCost({ purchaseId: 2, creditedAt: CREDITED_AT, creditedCents: CREDITED }),
            cancelledTrade(CANCELLED_ID, COST),
        ]);

        const purchases = (await listLatest()).filter(({ purchaseId }) => purchaseId !== null);

        expect(purchases.map(({ purchaseId, step }) => [purchaseId, step])).toEqual([
            [CANCELLED_ID, "bought"],
            [CANCELLED_ID, "cancelled"],
        ]);
    });
});
