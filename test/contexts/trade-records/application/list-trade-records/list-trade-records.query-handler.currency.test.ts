import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { ListTradeRecordsQuery } from "@/contexts/trade-records/application/list-trade-records/list-trade-records.query";
import { TradeRecordCurrency } from "@/contexts/trade-records/application/list-trade-records/trade-record-currency";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import { creditedTrade, manualPurchase, savedLedger } from "../__builders__/trade-ledger.builder";

const CREDITED_ID = 1001;
const MANUAL_ID = 1003;
const CREDITED_CENTS = 1500;
const EUR_AMOUNTS = {
    purchaseCents: 562,
    recommendedCents: 590,
    listedCents: 843,
    saleCents: 843,
    creditedCents: 843,
    profitCents: 281,
};
const UNKNOWN_AMOUNTS = { listedCents: null, saleCents: null, creditedCents: null, profitCents: null };

const ledger = () =>
    savedLedger(container, [
        creditedTrade({ purchaseId: CREDITED_ID, creditedCents: CREDITED_CENTS }),
        manualPurchase(MANUAL_ID),
    ]);

const askIn = (currency: TradeRecordCurrency, origin: TradeRecordOrigin) =>
    container.get(QUERY_BUS).ask(new ListTradeRecordsQuery({ currency, filters: { origin } }));

let container: Container;

describe("ListTradeRecordsQueryHandler in a currency", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should show every amount in the minor units of the asked currency", async () => {
        await ledger();

        const { items } = await askIn(TradeRecordCurrency.EUR, TradeRecordOrigin.BOT);

        expect(items[0]).toMatchObject(EUR_AMOUNTS);
    });

    it("Should name the currency of the amounts", async () => {
        await ledger();

        const page = await askIn(TradeRecordCurrency.EUR, TradeRecordOrigin.BOT);

        expect(page.currency).toBe(TradeRecordCurrency.EUR);
    });

    it("Should keep the amounts it doesn't know yet null", async () => {
        await ledger();

        const { items } = await askIn(TradeRecordCurrency.EUR, TradeRecordOrigin.MANUAL);

        expect(items[0]).toMatchObject(UNKNOWN_AMOUNTS);
    });

    it("Should name no currency when none is asked", async () => {
        await ledger();

        const page = await container.get(QUERY_BUS).ask(new ListTradeRecordsQuery({}));

        expect("currency" in page).toBe(false);
    });
});
