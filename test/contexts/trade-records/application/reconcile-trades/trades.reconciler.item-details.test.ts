import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { appliedSticker, itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_RECORD_FAILED_EVENTS_DAO,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import type { TradeItem } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";
import { mp7Withdrawal } from "../../external/http/csgoempire/__mocks__/trades.mock";
import {
    ACCOUNT_ID,
    MP7_BOUGHT_AT,
    MP7_ITEM_ID_WHEN_BOUGHT,
    purchaseTransaction,
} from "../../external/http/csgoempire/__mocks__/transactions.mock";
import { mp7Listed, withHistory } from "./__builders__/reconciled-records.builder";

const DAY_MS = 86_400_000;
const WITH_STICKER = { stickers: [{ name: "Sticker | Crown (Foil)", slot: 0, stickerId: 4001 }] };
const BAD_DETAILS = { stickers: "none", fade_percentage: {} } as unknown as Partial<TradeItem>;

const historyOf = (sent: Partial<TradeItem>) => {
    const { item } = mp7Withdrawal();
    const withdrawals = [mp7Withdrawal({ item: { ...item, ...sent } })];
    return withHistory(container, { transactions: [purchaseTransaction()], withdrawals });
};

const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);

let container: Container;

describe("TradesReconciler item details", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(MP7_BOUGHT_AT + DAY_MS);
    });

    it("Should describe the item of a purchase found only in the history, with a single lookup", async () => {
        const history = historyOf(WITH_STICKER);

        await reconcile();

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            origin: TradeRecordOrigin.MANUAL,
            ...itemDetails({ stickers: [appliedSticker()] }),
        });
        expect(history.calls.filter((call) => call === `withdrawal:${MP7_ITEM_ID_WHEN_BOUGHT}`)).toHaveLength(1);
    });

    it("Should record a purchase whose details are all bad, without them", async () => {
        historyOf(BAD_DETAILS);

        await reconcile();

        const failed = await container.get(TRADE_RECORD_FAILED_EVENTS_DAO).listUnresolved();
        expect(failed).toEqual([]);
        expect(await projectionOf(container)).toEqual([expect.objectContaining(itemDetails())]);
    });

    it("Should leave unknown the details of a trade recorded before they existed", async () => {
        historyOf(WITH_STICKER);
        await saved(container, mp7Listed());

        await reconcile();

        expect(await projectionOf(container)).toEqual([expect.objectContaining(itemDetails())]);
    });
});
