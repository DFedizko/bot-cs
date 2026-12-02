import type { Container } from "inversify";
import { INVENTORY_DAO } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import {
    DEPOSITABLE_ITEM_ID,
    depositableItem,
    inDepositItem,
} from "../../external/http/csgoempire/__mocks__/inventory.mock";

const OTHER_ACCOUNT_ID = 1;
const OTHER_ITEM_ID = 50800;
const FIRST_PAGE = { page: 1, pageSize: 20 };
const SECOND_PAGE_OF_ONE = { page: 2, pageSize: 1 };

let container: Container;

describe("InventoryDaoCsgAdapter", () => {
    beforeEach(() => {
        container = depositTestContainer({ items: [depositableItem(), inDepositItem()] });
    });

    it("Should list only the items the account can deposit", async () => {
        const { items } = await container.get(INVENTORY_DAO).list(DEPOSITOR_ACCOUNT_ID, FIRST_PAGE);

        expect(items.map(({ itemId }) => itemId)).toEqual([DEPOSITABLE_ITEM_ID]);
    });

    it("Should show what the caller needs to price an item", async () => {
        const item = depositableItem();

        const { items } = await container.get(INVENTORY_DAO).list(DEPOSITOR_ACCOUNT_ID, FIRST_PAGE);

        expect(items[0]).toEqual({
            itemId: item.id,
            assetId: String(item.asset_id),
            marketHashName: item.market_name,
            marketValue: item.market_value,
            wear: item.wear,
            iconUrl: item.icon_url,
        });
    });

    it("Should leave out items that are not tradable or under trade lock", async () => {
        container = depositTestContainer({
            items: [depositableItem({ tradable: false }), depositableItem({ id: OTHER_ITEM_ID, tradelock: true })],
        });

        const { total } = await container.get(INVENTORY_DAO).list(DEPOSITOR_ACCOUNT_ID, FIRST_PAGE);

        expect(total).toBe(0);
    });

    it("Should page the items", async () => {
        container = depositTestContainer({ items: [depositableItem(), depositableItem({ id: OTHER_ITEM_ID })] });

        const page = await container.get(INVENTORY_DAO).list(DEPOSITOR_ACCOUNT_ID, SECOND_PAGE_OF_ONE);

        expect(page).toMatchObject({ items: [{ itemId: OTHER_ITEM_ID }], total: 2 });
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const listing = container.get(INVENTORY_DAO).list(OTHER_ACCOUNT_ID, FIRST_PAGE);

        await expect(listing).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
