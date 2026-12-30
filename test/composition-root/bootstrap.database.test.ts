import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { DATABASE_MIGRATOR, DATABASE_STARTUP } from "@/packages/external/database/database.identifiers";
import { CSG_WS_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import {
    BIDDING_PAUSE_CACHE,
    WANTED_ITEM_CACHE,
    WANTED_ITEM_REPO_DAO_IMPL,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import { buildWantedItem } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";
import { maxForPercentage } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";

const DRY_RUN_ENV = "development";
const ACCOUNT_ID = 1;
const ITEM_NAME = "AWP | Asiimov (Field-Tested)";
const MIGRATION_FAILURE = "broken migration";
const NEW_ITEM_EVENT = "new_item";
const DATABASE_READY = "database ready";
const WANTED_ITEMS_LOADED = "wanted items loaded";
const PAUSES_LOADED = "pauses loaded";
const LISTENING_TO_NEW_ITEMS = "listening to new items";

const storedAsiimov = () => buildWantedItem({ accountId: ACCOUNT_ID, name: ITEM_NAME, maxFor: maxForPercentage("-3") });

const recordStartupSteps = async (steps: string[]) => {
    const prepare = container.get(DATABASE_STARTUP).prepare.bind(container.get(DATABASE_STARTUP));
    jest.spyOn(container.get(DATABASE_STARTUP), "prepare").mockImplementation(async () => {
        await prepare();
        steps.push(DATABASE_READY);
    });
    const load = container.get(WANTED_ITEM_CACHE).load.bind(container.get(WANTED_ITEM_CACHE));
    jest.spyOn(container.get(WANTED_ITEM_CACHE), "load").mockImplementation(async () => {
        await load();
        steps.push(WANTED_ITEMS_LOADED);
    });
    jest.spyOn(container.get(BIDDING_PAUSE_CACHE), "load").mockImplementation(async () => {
        await Promise.resolve();
        steps.push(PAUSES_LOADED);
    });
    jest.spyOn(await container.getAsync(CSG_WS_CLIENT), "on").mockImplementation((event) => {
        if (event === NEW_ITEM_EVENT) steps.push(LISTENING_TO_NEW_ITEMS);
    });
};

let container: Container;

describe("Bootstrap database", () => {
    beforeEach(() => {
        container = testContainer(DRY_RUN_ENV);
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should prepare the database, then load the wanted items and the pauses, before listening to new items", async () => {
        const steps: string[] = [];
        await recordStartupSteps(steps);

        await new Bootstrap(container).run();

        expect(steps).toEqual([DATABASE_READY, WANTED_ITEMS_LOADED, PAUSES_LOADED, LISTENING_TO_NEW_ITEMS]);
    });

    it("Should serve the wanted items stored before it started", async () => {
        await container.get(WANTED_ITEM_REPO_DAO_IMPL).save(storedAsiimov());
        await new Bootstrap(container).run();

        const wantedItem = await container
            .get(WANTED_ITEM_CACHE)
            .findByName(new AccountId(ACCOUNT_ID), new MarketHashName(ITEM_NAME));

        expect(wantedItem?.toPrimitives()).toEqual(storedAsiimov().toPrimitives());
    });

    it("Should not start when a migration fails", async () => {
        jest.spyOn(container.get(DATABASE_MIGRATOR), "migrate").mockImplementation(() => {
            throw new Error(MIGRATION_FAILURE);
        });

        const running = new Bootstrap(container).run();

        await expect(running).rejects.toThrow(MIGRATION_FAILURE);
    });
});
