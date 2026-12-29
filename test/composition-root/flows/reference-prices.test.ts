import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID } from "./__builders__/live-world.builder";
import { LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, sellerSends } from "./__builders__/receiving.builder";
import { buyerAccepts, listItem, SALE_TIME, showInInventory } from "./__builders__/selling.builder";

const BOUGHT_REFERENCE = skinLot().suggestedCents;
const LISTED_REFERENCE = BOUGHT_REFERENCE + 100;
const SALE_REFERENCE = BOUGHT_REFERENCE + 250;

let world: LiveWorld;

const buyItem = async (): Promise<void> => {
    await buyNow(world, skinLot());
    sellerSends(world, skinLot());
    await world.pass(8 * DAY, 10 * MINUTE);
};

const listAt = (valueCents: number): Promise<number> => {
    const [{ assetid }] = world.steam.itemsOf(OUR_STEAM_ID);
    showInInventory(world, String(assetid), valueCents);
    return listItem(world);
};

describe("Reference prices", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should keep the market price of each moment while it rises between buying and selling", async () => {
        await buyItem();
        const id = await listAt(LISTED_REFERENCE);
        await world.pass(2 * DAY, 10 * MINUTE);
        world.market.deposits.recommend(id, SALE_REFERENCE);
        world.market.deposits.buyerBuys(id, world.buyer);
        await world.pass(SALE_TIME);
        buyerAccepts(world, id);
        await world.pass(7 * DAY + HOUR, 10 * MINUTE);

        expect(await world.recordOf(LOT_ID)).toMatchObject({
            status: TradeRecordStatus.CREDITED,
            depositId: id,
            purchaseReferenceCents: BOUGHT_REFERENCE,
            listedReferenceCents: LISTED_REFERENCE,
            saleReferenceCents: SALE_REFERENCE,
        });
    });

    it("Should leave the sale's price unknown when the bot was down at the sale and reads it hours later", async () => {
        await buyItem();
        const id = await listAt(LISTED_REFERENCE);
        world.market.deposits.buyerBuys(id, world.buyer);
        await world.restart(HOUR);
        world.market.deposits.recommend(id, SALE_REFERENCE);
        await world.pass(SALE_TIME);

        expect(await world.recordOf(LOT_ID)).toMatchObject({
            status: TradeRecordStatus.SOLD,
            listedReferenceCents: LISTED_REFERENCE,
            saleReferenceCents: null,
        });
    });
});
