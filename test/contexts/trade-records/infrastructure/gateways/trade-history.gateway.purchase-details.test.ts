import type { Container } from "inversify";
import {
    appliedSticker,
    fullItemDetails,
    itemDetails,
} from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";
import type { TradeItem } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    CSG_TRADE_HISTORY_HTTP,
    TRADE_HISTORY_GATEWAY,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { CsgTradeHistoryHttpFakeAdapter } from "../../external/http/csgoempire/csg-trade-history.http.fake-adapter";
import { CASE_DEPOSIT_ID, caseWithdrawal } from "../../external/http/csgoempire/__mocks__/case-purchase.mock";
import { mp7Withdrawal } from "../../external/http/csgoempire/__mocks__/trades.mock";
import { MP7_ITEM_ID_WHEN_BOUGHT, purchaseReporting } from "../../external/http/csgoempire/__mocks__/transactions.mock";

const CROWN = "Sticker | Crown (Foil)";
const LIL_AVA = "Charm | Lil' Ava";
const DOPPLER = "★ Karambit | Doppler (Factory New) - Ruby";
const SPECIAL_ITEMS: { title: string; sent: Partial<TradeItem>; details: ItemDetails }[] = [
    {
        title: "every detail as sent",
        sent: {
            fade_percentage: "97.50000000000000",
            blue_percentage: "62.40000000000000",
            stickers: [
                { name: CROWN, slot: 0, stickerId: 4001 },
                { name: CROWN, slot: 2, stickerId: 4001, offsetX: 0.25, offsetY: -0.5 },
            ],
            keychains: [{ name: LIL_AVA, slot: 0, keychainId: 12 }],
        },
        details: fullItemDetails({ phase: null }),
    },
    {
        title: "the phase of a Doppler, with an empty list of stickers",
        sent: { market_name: DOPPLER, stickers: [], keychains: [] },
        details: itemDetails({ phase: DopplerPhase.RUBY, stickers: [], charms: [] }),
    },
    {
        title: "the stickers of the docs",
        sent: { stickers: [{ sticker_id: 4001, wear: 0.1, name: CROWN, image: "https://example.com/crown.png" }] },
        details: itemDetails({ stickers: [appliedSticker({ slot: null, wear: 0.1 })] }),
    },
    {
        title: "what is good among bad details",
        sent: {
            fade_percentage: "97.5%",
            blue_percentage: 62.4,
            stickers: [null, { slot: 1 }, { name: CROWN, slot: 0, stickerId: 4001 }],
            keychains: "a charm",
        } as unknown as Partial<TradeItem>,
        details: itemDetails({ bluePercentage: 62.4, stickers: [appliedSticker()] }),
    },
    { title: "nothing when nothing is sent", sent: {}, details: itemDetails() },
];

const LONG_AGO = 0;
const REPORTED_PERCENTAGES = [
    { percent: -3.73, bps: -373 },
    { percent: -6, bps: -600 },
    { percent: 8.42, bps: 842 },
    { percent: 0, bps: 0 },
    { percent: -4.056, bps: -406 },
];
const NOT_REPORTED = [undefined, null];
const NO_FLOAT = [{ wear: null }, {}];

const purchasesReporting = async (percent: number | null | undefined) => {
    const scenario = { transactions: [purchaseReporting(percent)] };
    container.rebind(CSG_TRADE_HISTORY_HTTP).toConstantValue(new CsgTradeHistoryHttpFakeAdapter(scenario));
    return (await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO)).purchases;
};

const purchaseWith = (sent: Partial<TradeItem>) => {
    const { item } = mp7Withdrawal();
    const scenario = { withdrawals: [mp7Withdrawal({ item: { ...item, ...sent } })] };
    container.rebind(CSG_TRADE_HISTORY_HTTP).toConstantValue(new CsgTradeHistoryHttpFakeAdapter(scenario));
    return container.get(TRADE_HISTORY_GATEWAY).findPurchase(MP7_ITEM_ID_WHEN_BOUGHT);
};

let container: Container;

describe("TradeHistoryGatewayCsgAdapter purchase details", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each(REPORTED_PERCENTAGES)(
        "Should translate $percent percent into $bps basis points",
        async ({ percent, bps }) => {
            const [purchase] = await purchasesReporting(percent);

            expect(purchase.aboveReferenceBps).toBe(bps);
        },
    );

    it.each(NOT_REPORTED)("Should leave the percentage unknown when CSGOEmpire reports %p", async (percent) => {
        const [purchase] = await purchasesReporting(percent);

        expect(purchase.aboveReferenceBps).toBeNull();
    });

    it.each(NO_FLOAT)("Should read a case, sent with the float %j, as an item without a float", async (float) => {
        const scenario = { withdrawals: [caseWithdrawal(float)] };
        container.rebind(CSG_TRADE_HISTORY_HTTP).toConstantValue(new CsgTradeHistoryHttpFakeAdapter(scenario));

        const purchase = await container.get(TRADE_HISTORY_GATEWAY).findPurchase(CASE_DEPOSIT_ID);

        expect(purchase?.wearFloat).toBeNull();
    });

    it.each(SPECIAL_ITEMS)("Should read $title", async ({ sent, details }) => {
        const purchase = await purchaseWith(sent);

        expect(purchase?.itemDetails).toEqual(details);
    });
});
