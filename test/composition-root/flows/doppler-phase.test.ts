import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { PhasedItemName } from "@/contexts/shared-kernel/domain/phased-item-name";
import { BUYER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { HOUR, LiveWorld, MINUTE, OUR_STEAM_ID, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";
import { ourItems, sellerSends, steamItem } from "./__builders__/receiving.builder";
import {
    buyerAccepts,
    offeredAssets,
    SALE_TIME,
    saleRecord,
    sellItem,
    showInInventory,
    SOLD_ASSET,
} from "./__builders__/selling.builder";

const NAME_ON_STEAM = "★ StatTrak™ Karambit | Doppler (Factory New)";
const nameOf = (phase: DopplerPhase) => PhasedItemName.of(NAME_ON_STEAM, phase).getMarketHashName();
const RUBY = nameOf(DopplerPhase.RUBY);
const OTHER_KNIFE = "32000000099";
const MAX_PRICE = 1_200;
const AUCTION_AND_PURCHASE = 6 * MINUTE;
const rubyLot = () => skinLot({ marketName: RUBY });
const lotOnSteam = () => skinLot({ marketName: NAME_ON_STEAM });

let world: LiveWorld;

const winRuby = async (): Promise<void> => {
    await world.wants(RUBY, MAX_PRICE);
    world.market.auctions.list(rubyLot());
    await world.pass(AUCTION_AND_PURCHASE);
};

const ownRuby = (): void => {
    world.steam.itemsOf(OUR_STEAM_ID).push(steamItem(lotOnSteam(), SOLD_ASSET));
    showInInventory(world, SOLD_ASSET, LOT_PRICE, rubyLot());
};

describe("Doppler phase", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should win a Ruby and accept the seller's offer, which carries the name without the phase", async () => {
        await winRuby();
        const offer = sellerSends(world, rubyLot(), { gives: [steamItem(lotOnSteam())] });
        await world.pass(2 * MINUTE);

        expect(offer.state).toBe(STEAM_OFFER_STATE.ACCEPTED);
        expect(ourItems(world)).toEqual([NAME_ON_STEAM]);
        expect(world.market.purchases.receipts).toHaveLength(1);
        expect(await world.recordOf(LOT_ID)).toMatchObject({
            marketHashName: RUBY,
            status: TradeRecordStatus.TRADE_LOCKED,
        });
    });

    it("Should refuse another knife with the same name on Steam and dispute the purchase", async () => {
        await winRuby();
        const offer = sellerSends(world, rubyLot(), { gives: [steamItem(lotOnSteam(), OTHER_KNIFE)] });
        await world.pass(HOUR);

        expect(offer.state).toBe(STEAM_OFFER_STATE.ACTIVE);
        expect(ourItems(world)).toEqual([]);
        expect(world.market.purchases.disputes).toEqual([world.market.purchases.idOf(LOT_ID)]);
    });

    it.each([
        ["another phase", RUBY, nameOf(DopplerPhase.PHASE_2)],
        ["a phase when only the plain name is wanted", NAME_ON_STEAM, RUBY],
    ])("Should not bid on %s", async (_case, wanted, listed) => {
        await world.wants(wanted, MAX_PRICE);
        world.market.auctions.list(skinLot({ marketName: listed }));
        await world.pass(10 * SECOND);

        expect(world.bidsOn(LOT_ID)).toEqual([]);
    });

    it("Should sell a Ruby from the listing to the buyer's trade with one right offer", async () => {
        ownRuby();
        const id = await sellItem(world);
        await world.pass(SALE_TIME);
        expect(offeredAssets(world)).toEqual([{ to: BUYER_STEAM_ID, gives: [SOLD_ASSET], asks: [] }]);
        expect(world.market.deposits.markedAsSent).toEqual([id]);

        buyerAccepts(world, id);
        await world.pass(MINUTE);

        expect(await saleRecord(world, id)).toMatchObject({
            marketHashName: RUBY,
            status: TradeRecordStatus.REVERSIBLE,
        });
        expect(ourItems(world)).toEqual([]);
    });
});
