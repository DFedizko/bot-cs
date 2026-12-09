import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { WANTED_ITEM_DAO } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import { MaxForType } from "@/contexts/trading/bidding/domain/wanted-item/max-for/max-for";
import type { WantedItemRow } from "@/contexts/trading/bidding/infrastructure/persistence/wanted-item.row";

const ACCOUNT_ID = 1;
const OTHER_ACCOUNT_ID = 2;
const ASIIMOV = "AWP | Asiimov (Field-Tested)";
const REDLINE = "AK-47 | Redline (Field-Tested)";
const ADDED_AT = Date.parse("2026-11-20T14:03:00.000Z");
const UPDATED_AT = Date.parse("2026-12-09T10:00:00.000Z");
const LATER = Date.parse("2026-12-10T10:00:00.000Z");
const MAX_VALUE_CENTS = 19400;
const STORED_ROWS = "SELECT enabled, added_at, updated_at FROM bidding_wanted_items";

type StoredRow = { enabled: number; added_at: number; updated_at: number };

const row = (overrides: Partial<WantedItemRow> = {}): WantedItemRow => ({
    accountId: ACCOUNT_ID,
    marketHashName: ASIIMOV,
    maxForType: MaxForType.PERCENTAGE,
    maxForPercentage: "-3",
    maxForValueCents: null,
    enabled: true,
    addedAt: ADDED_AT,
    updatedAt: UPDATED_AT,
    ...overrides,
});

const valueRow = (overrides: Partial<WantedItemRow> = {}) =>
    row({ maxForType: MaxForType.VALUE, maxForPercentage: null, maxForValueCents: MAX_VALUE_CENTS, ...overrides });

const upsertAll = (rows: WantedItemRow[]) =>
    rows.reduce((done, next) => done.then(() => container.get(WANTED_ITEM_DAO).upsert(next)), Promise.resolve());

const storedRows = () => container.get(DATABASE).$client.query<StoredRow, []>(STORED_ROWS).all();

let container: Container;

describe("WantedItemDaoDrizzle", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should find the row of an account's item by its name", async () => {
        await upsertAll([row(), row({ accountId: OTHER_ACCOUNT_ID, enabled: false })]);

        const found = await container.get(WANTED_ITEM_DAO).findByName(ACCOUNT_ID, ASIIMOV);

        expect(found).toEqual(row());
    });

    it("Should find nothing for an item the account doesn't want", async () => {
        await upsertAll([row({ accountId: OTHER_ACCOUNT_ID })]);

        const found = await container.get(WANTED_ITEM_DAO).findByName(ACCOUNT_ID, ASIIMOV);

        expect(found).toBeUndefined();
    });

    it("Should replace the row of the same item and keep when it was added", async () => {
        await upsertAll([row(), valueRow({ addedAt: LATER, updatedAt: LATER })]);

        const rows = await container.get(WANTED_ITEM_DAO).findAll();

        expect(rows).toEqual([valueRow({ updatedAt: LATER })]);
    });

    it("Should find the rows of every account", async () => {
        await upsertAll([row(), valueRow({ accountId: OTHER_ACCOUNT_ID, marketHashName: REDLINE })]);

        const rows = await container.get(WANTED_ITEM_DAO).findAll();

        expect(rows).toEqual([row(), valueRow({ accountId: OTHER_ACCOUNT_ID, marketHashName: REDLINE })]);
    });

    it("Should delete only the row of the given account", async () => {
        await upsertAll([row(), row({ accountId: OTHER_ACCOUNT_ID })]);

        await container.get(WANTED_ITEM_DAO).delete(ACCOUNT_ID, ASIIMOV);

        expect(await container.get(WANTED_ITEM_DAO).findAll()).toEqual([row({ accountId: OTHER_ACCOUNT_ID })]);
    });

    it("Should store the enabled state as 0 or 1 and the times as epoch milliseconds", async () => {
        await upsertAll([row({ enabled: false })]);

        const stored = storedRows();

        expect(stored).toEqual([{ enabled: 0, added_at: ADDED_AT, updated_at: UPDATED_AT }]);
    });

    it("Should refuse a row whose max doesn't match its type", async () => {
        const upserting = container.get(WANTED_ITEM_DAO).upsert(row({ maxForValueCents: MAX_VALUE_CENTS }));

        await expect(upserting).rejects.toThrow();
    });
});
