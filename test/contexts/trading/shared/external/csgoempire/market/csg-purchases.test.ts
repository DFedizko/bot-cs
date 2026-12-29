import type { GetActiveTrades } from "@/contexts/delivery/infrastructure/http/csgoempire/get-active-trades";
import type { TradeStatusUpdate } from "@/contexts/delivery/infrastructure/ws/csgoempire/trade-status";
import { PURCHASE_ENDINGS } from "./__mocks__/csg-endings.mock";
import { listenTo, lot, LOT_ID, openMarket, START } from "./__builders__/market.builder";

let world: ReturnType<typeof openMarket>;
let received: unknown[];

const buy = async () => {
    world.market.auctions.list(lot({ endsAt: null }));
    await world.http.post(`/trading/deposit/${LOT_ID}/withdraw`, { body: { coin_value: 1_000 } });
};
const seen = () => received.map((event) => (event as [TradeStatusUpdate])[0].data);
const statuses = () => seen().map(({ status, status_message }) => [status, status_message]);

describe("CSGOEmpire purchases", () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: START });
        world = openMarket();
        received = listenTo(world.account, "trade_status");
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("Should start a purchase as Processing, with a status the docs lack, when a test asks", async () => {
        world.market.purchases.startsProcessing = true;
        await buy();
        const active = await world.http.get<GetActiveTrades.Response>("/trading/user/trades");
        world.market.purchases.sellerConfirms(LOT_ID);
        world.market.purchases.sellerSends(LOT_ID);

        expect(active.data.withdrawals).toMatchObject([{ item_id: LOT_ID, status: 201 }]);
        expect(statuses()).toEqual([
            [201, "Processing"],
            [3, "Sending"],
            [5, "Sent"],
        ]);
    });

    it.each([PURCHASE_ENDINGS.sellerFailed, PURCHASE_ENDINGS.neverSent])(
        "Should give the coins back when it ends with: %s",
        async (message) => {
            await buy();
            world.market.purchases.fails(LOT_ID, message);

            expect(statuses().at(-1)).toEqual([8, message]);
            expect(world.account.balance).toBe(10_000);
        },
    );

    it("Should keep the coins of a purchase that its automation completes", async () => {
        await buy();
        world.market.purchases.completes(LOT_ID, PURCHASE_ENDINGS.byAutomation);

        expect(statuses().at(-1)).toEqual([13, PURCHASE_ENDINGS.byAutomation]);
        expect(world.account.balance).toBe(9_000);
    });

    it("Should send the same ended purchase again as it was", async () => {
        await buy();
        world.market.purchases.completes(LOT_ID);
        world.market.purchases.repeatEndings(world.account);

        expect(seen().at(-1)).toEqual(seen().at(-2)!);
    });

    it("Should leave out the item details that the marketplace leaves out", async () => {
        world.market.auctions.list(lot({ endsAt: null, details: { fade_percentage: "81.85491887340200" } }));
        await world.http.post(`/trading/deposit/${LOT_ID}/withdraw`, { body: { coin_value: 1_000 } });
        const [{ item }] = seen();

        expect(item).toMatchObject({ fade_percentage: "81.85491887340200", blue_percentage: null });
        ["keychains", "stickers", "preview_id"].forEach((field) => expect(item).not.toHaveProperty(field));
    });
});
