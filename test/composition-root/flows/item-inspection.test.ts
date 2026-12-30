import { steamProperties, inspectedItem } from "@/contexts/delivery/__builders__/steam-asset-properties.builder";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import type { SteamLibraryItem } from "@/contexts/delivery/external/steam/steam-libraries";
import { steamRateLimited } from "@/contexts/delivery/external/steam/network/__mocks__/steam-errors.mock";
import { notInspected } from "@/contexts/shared-kernel/domain/__builders__/item-inspection.builder";
import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORDS_REBUILDER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import type { Lot } from "@/contexts/trading/shared/external/csgoempire/market/csg-auctions.fake";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID } from "./__builders__/live-world.builder";
import { LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, ourItems, sellerSends, statusOf, steamItem } from "./__builders__/receiving.builder";
import { listItem, showInInventory } from "./__builders__/selling.builder";

const NEXT_RUN = 11 * MINUTE;
const LOCK = 8 * DAY;
const INSPECTED = "trade_record.item_inspected";
const INSPECTING = /^getExchangeDetails$/;
const READING_STEPS = ["getExchangeDetails", "getInventoryContents"];
const SECOND_LOT_ID = LOT_ID + 1;
const FIRST = { patternNumber: 11, wearFloat: 0.125, paintIndex: 419 };
const SECOND_COPY = { patternNumber: 22, wearFloat: 0.25, paintIndex: 419 };

let world: LiveWorld;

const inspectable = (lot: Lot, facts = {}): SteamLibraryItem => ({
    ...steamItem(lot),
    asset_properties: steamProperties(facts),
});
const receive = async (lot = skinLot(), item = inspectable(lot)): Promise<string> => {
    await buyNow(world, lot);
    const offer = sellerSends(world, lot, { gives: [item] });
    await world.pass(2 * MINUTE);
    return offer.id;
};
const inspections = async () =>
    (await world.bot.get(TRADE_RECORD_EVENTS_DAO).readAll()).filter(({ eventType }) => eventType === INSPECTED);
const readings = (): number => world.steam.calls.filter((call) => INSPECTING.test(call)).length;

describe("Inspecting the items we receive", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should save the pattern, the exact float and the paint index when the item arrives", async () => {
        await receive();

        expect(await world.recordOf(LOT_ID)).toMatchObject(inspectedItem());
        expect(await inspections()).toHaveLength(1);
    });

    it("Should give each of two copies of the same skin its own facts", async () => {
        const copy = skinLot({ depositId: SECOND_LOT_ID, assetId: "90000000999" });
        await receive(skinLot(), inspectable(skinLot(), FIRST));

        await receive(copy, inspectable(copy, SECOND_COPY));

        expect(await world.recordOf(LOT_ID)).toMatchObject(FIRST);
        expect(await world.recordOf(SECOND_LOT_ID)).toMatchObject(SECOND_COPY);
    });

    it("Should read an item hidden while locked once its trade lock ends", async () => {
        world.steam.hidesArrivals = true;
        await receive();
        await world.pass(NEXT_RUN);
        expect(await world.recordOf(LOT_ID)).toMatchObject(notInspected());
        world.steam.hidesArrivals = false;

        await world.pass(LOCK, HOUR);

        expect(await world.recordOf(LOT_ID)).toMatchObject({ status: TradeRecordStatus.TRADABLE, ...inspectedItem() });
        expect(readings()).toBe(2);
    });

    it("Should read items whose locks end together one after another", async () => {
        const copy = skinLot({ depositId: SECOND_LOT_ID, assetId: "90000000999" });
        world.steam.hidesArrivals = true;
        await receive(skinLot(), inspectable(skinLot(), FIRST));
        await receive(copy, inspectable(copy, SECOND_COPY));
        await world.pass(NEXT_RUN);
        world.steam.hidesArrivals = false;
        world.steam.calls.length = 0;

        await world.pass(LOCK, HOUR);

        const steps = world.steam.calls.filter((call) => READING_STEPS.includes(call));
        expect(steps).toEqual([...READING_STEPS, ...READING_STEPS]);
        expect(await world.recordOf(LOT_ID)).toMatchObject(FIRST);
        expect(await world.recordOf(SECOND_LOT_ID)).toMatchObject(SECOND_COPY);
    });

    it("Should never keep asking Steam about an item it doesn't show", async () => {
        world.steam.hidesArrivals = true;
        await receive();
        await world.pass(NEXT_RUN);

        await world.pass(2 * LOCK, HOUR);

        expect({ readings: readings(), saved: await inspections() }).toEqual({ readings: 2, saved: [] });
    });

    it("Should receive and list the item as usual when Steam fails to show it", async () => {
        world.steam.failures.failNext(INSPECTING, steamRateLimited(), 2);
        await receive();
        showInInventory(world, String(world.steam.itemsOf(OUR_STEAM_ID)[0].assetid));

        await listItem(world);

        expect(ourItems(world)).toHaveLength(1);
        expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.LISTED);
        expect(await world.recordOf(LOT_ID)).toMatchObject(notInspected());
        expect(world.events(DELIVERY_LOG_EVENTS.INSPECTION_FAILED)).toHaveLength(2);
        expect(world.alerts()).toEqual([]);
    });

    it("Should save the same facts once when the receipt is announced twice", async () => {
        const steamOfferId = await receive();
        const purchaseId = world.market.purchases.idOf(LOT_ID);
        const again = new ItemReceivedEvent({ accountId: ACCOUNT_ID, purchaseId, tradeLockEndsAt: null, steamOfferId });

        await world.bot.get(ASYNC_EVENT_BUS).publish([again]);
        await world.pass(MINUTE);

        expect(await inspections()).toHaveLength(1);
    });

    it("Should show the same facts after a restart and a rebuild", async () => {
        await receive();
        const before = await world.recordOf(LOT_ID);
        await world.restart();

        await world.bot.get(TRADE_RECORDS_REBUILDER).rebuild();

        expect(await world.recordOf(LOT_ID)).toEqual(before);
    });
});
