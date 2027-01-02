import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { ACTIVITY_LOG_EVENTS } from "@/contexts/activity/application/activity.log-events";
import { RecallTradesCommand } from "@/contexts/activity/application/recall-trades/recall-trades.command";
import type { PresentState } from "@/contexts/activity/application/watch-activity/watch-activity.response";
import { ACTIVITY_CATALOG_TIMER, TRADE_HISTORY } from "@/contexts/activity/external/di/activity.identifiers";
import {
    ASIIMOV_IMAGE_URL,
    catalogRow,
    CROWN_IMAGE_URL,
    itemRow,
} from "@/contexts/catalog/__builders__/catalog-row.builder";
import { CATALOG_LOOKUP, CATALOG_SOURCE } from "@/contexts/catalog/external/di/catalog.identifiers";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { TimerFakeAdapter } from "@/packages/external/scheduling/timer.fake-adapter";
import { happen } from "../__builders__/activity.builder";
import { ACCOUNT_ID, decided, purchase, sale, seen } from "../__builders__/commands.builder";
import { details } from "../__builders__/details.builder";
import { presentState, watch } from "../__builders__/watching.builder";
import { pastStep } from "../recall-trades/__builders__/past-step.builder";

const CASE = "Kilowatt Case";
const CASE_IMAGE_URL = "https://images.test/kilowatt.png";
const UNKNOWN = "AWP | Not In The Catalog (Field-Tested)";
const ASIIMOV_LOOKS = {
    imageUrl: ASIIMOV_IMAGE_URL,
    type: ItemType.SKIN,
    rarity: Rarity.COVERT,
    wearName: "Field-Tested",
};
const CATALOG = [
    catalogRow(),
    itemRow(),
    catalogRow({
        type: ItemType.CASE,
        marketHashName: CASE,
        name: CASE,
        imageUrl: CASE_IMAGE_URL,
        rarity: null,
        wear: null,
    }),
];
const BARE_STICKER = { name: "Crown (Foil)", imageUrl: null, wear: 0.3 };
const RECORDED = details({ wearFloat: 0.2531, fadePercentage: 97.5, stickers: [BARE_STICKER] });
const LISTED = pastStep({ factKey: "deposit:4:listed", step: "listed", details: RECORDED });
const LIVE = details({ imageUrl: "https://images.test/live.png", type: "Sniper Rifle", rarity: "Live Rarity" });
const LIVE_STICKER = { name: "Sticker | Crown (Foil)", imageUrl: "https://images.test/live-crown.png", wear: 0.12 };
const UNKNOWN_STICKER = { name: "Sticker | Not In The Catalog", imageUrl: null, wear: null };
const CATALOG_DOWN = new Error("The catalog is down");

let container: Container;

const catalogFails = () => jest.spyOn(container.get(CATALOG_LOOKUP), "findByNames").mockRejectedValue(CATALOG_DOWN);
const catalogNeverLoads = () =>
    jest.spyOn(container.get(CATALOG_SOURCE), "load").mockReturnValue(new Promise(() => undefined));
const looksOf = ({ skins, finished }: PresentState) => [...skins, ...finished].map((item) => item.details);
const nextOf = async (page: Awaited<ReturnType<typeof watch>>) => (await page.next()).value.data;

describe("WatchActivityQueryHandler and the details of an item", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter());
        jest.spyOn(container.get(CATALOG_SOURCE), "load").mockResolvedValue(CATALOG);
    });

    it("Should show a recalled item with what the trade record and the catalog know", async () => {
        jest.spyOn(container.get(TRADE_HISTORY), "listLatest").mockResolvedValue([LISTED]);
        await happen(container, new RecallTradesCommand(ACCOUNT_ID));

        const state = await presentState(container);

        const stickers = [{ ...BARE_STICKER, imageUrl: CROWN_IMAGE_URL }];
        expect(looksOf(state)).toEqual([{ ...RECORDED, ...ASIIMOV_LOOKS, stickers }]);
    });

    it("Should give the stickers of an item the pictures that aren't known yet", async () => {
        const stickers = [{ ...LIVE_STICKER, imageUrl: null }, UNKNOWN_STICKER, LIVE_STICKER];
        await happen(container, decided({ details: { ...LIVE, stickers } }));

        const state = await presentState(container);

        expect(state.skins[0].details?.stickers).toEqual([
            { ...LIVE_STICKER, imageUrl: CROWN_IMAGE_URL },
            UNKNOWN_STICKER,
            LIVE_STICKER,
        ]);
    });

    it("Should show a finished item, and an entry about it, as the catalog knows it", async () => {
        await happen(container, sale("credited"));

        const state = await presentState(container);

        expect(looksOf(state)).toEqual([details(ASIIMOV_LOOKS)]);
        expect(state.entries).toMatchObject([{ kind: "credited", details: ASIIMOV_LOOKS }]);
    });

    it("Should tell an open page how an item first heard of through its sale looks", async () => {
        const page = await watch(container);
        await page.next();
        await happen(container, sale("listed"));

        const entry = await nextOf(page);

        expect(entry).toMatchObject({ kind: "listed", details: details(ASIIMOV_LOOKS) });
    });

    it("Should tell the news that is about no item as it is", async () => {
        const page = await watch(container);
        await page.next();
        await happen(container, seen(1));

        const entry = await nextOf(page);

        expect(entry).not.toHaveProperty("details");
    });

    it("Should fill from the catalog only what the marketplace didn't tell", async () => {
        await happen(container, decided({ details: LIVE }));

        const state = await presentState(container);

        expect(looksOf(state)).toEqual([{ ...LIVE, wearName: ASIIMOV_LOOKS.wearName }]);
    });

    it("Should give a case its picture, and no wear or float", async () => {
        await happen(container, sale("listed", { itemName: CASE }));

        const state = await presentState(container);

        expect(looksOf(state)).toEqual([details({ imageUrl: CASE_IMAGE_URL, type: ItemType.CASE })]);
    });

    it("Should know nothing of an item the catalog doesn't know, nor of one without a name", async () => {
        await happen(
            container,
            sale("listed", { itemName: UNKNOWN }),
            purchase("offer_accepted", { itemId: "unnamed", itemName: null }),
        );

        const state = await presentState(container);

        expect(looksOf(state)).toEqual([null, null]);
    });

    it("Should show what it knows when the catalog fails, and log it", async () => {
        catalogFails();
        await happen(container, decided({ details: LIVE }));

        const state = await presentState(container);

        expect(looksOf(state)).toEqual([LIVE]);
        expect(logged(container).entriesOf(ACTIVITY_LOG_EVENTS.CATALOG_UNAVAILABLE)).not.toEqual([]);
    });

    it("Should show what it knows when the catalog can't be loaded", async () => {
        jest.spyOn(container.get(CATALOG_SOURCE), "load").mockRejectedValue(CATALOG_DOWN);
        await happen(container, decided({ details: LIVE }));

        const state = await presentState(container);

        expect(looksOf(state)).toEqual([LIVE]);
    });

    it("Should not make the page wait long for a catalog that is still loading", async () => {
        catalogNeverLoads();
        container.rebind(ACTIVITY_CATALOG_TIMER).toConstantValue(new TimerFakeAdapter());
        await happen(container, sale("listed"));

        const state = await presentState(container);

        expect(looksOf(state)).toEqual([null]);
    });
});
