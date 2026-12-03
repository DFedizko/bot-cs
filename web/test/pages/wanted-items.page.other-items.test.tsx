import { afterEach, describe, expect, it } from "bun:test";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mswServer } from "@/__setup__/msw-server";
import { captureBodies } from "./__builders__/capture-bodies";
import { openAddDialog, searchCatalog } from "./__builders__/open-add-dialog";
import { renderWantedItems } from "./__builders__/render-wanted-items";

const CROWN = "Sticker | Crown (Foil)";
const CASE_KEY = "CS:GO Case Key";
const KILOWATT = "Kilowatt Case";
const DARRYL = "Bloody Darryl The Strapped | The Professionals";
const WEARS_GROUP = { name: "Wears" };
const WEAR_PILL = /Factory New|Minimal Wear|Field-Tested|Well-Worn|Battle-Scarred/;

const itemCard = (name: string) => screen.getByRole("article", { name });

describe("WantedItemsPage items that are not skins", () => {
    afterEach(() => mswServer.events.removeAllListeners());

    it("Should show a sticker's rarity and type in the search, with no wear", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "crown foil");

        const option = await screen.findByRole("option", { name: CROWN });
        expect(option).toHaveTextContent("Exotic · Sticker");
        expect(option).not.toHaveTextContent(WEAR_PILL);
    });

    it("Should show only the type of an item without rarity in the search", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "case key");

        expect(await screen.findByRole("option", { name: CASE_KEY })).toHaveTextContent(/^CS:GO Case KeyKey$/);
    });

    it("Should show the sticker in the add dialog without a wear picker", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        const dialog = await openAddDialog(user, "crown foil", CROWN);

        expect(within(dialog).getByRole("region", { name: CROWN })).toHaveTextContent("Exotic · Sticker");
        expect(within(dialog).queryByRole("group", WEARS_GROUP)).not.toBeInTheDocument();
    });

    it("Should add a case by its market name", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const posts = captureBodies("POST");
        const dialog = await openAddDialog(user, "fracture case", "Fracture Case");

        await user.click(within(dialog).getByRole("button", { name: /^Add/ }));

        await screen.findByRole("article", { name: "Fracture Case" });
        expect(posts.map(({ body }) => (body as { name: string }).name)).toEqual(["Fracture Case"]);
    });

    it("Should show a wanted case's rarity, type and name on its card, with no wear", async () => {
        await renderWantedItems("?pageSize=72");

        expect(itemCard(KILOWATT)).toHaveTextContent(/Base Grade.*Case.*Kilowatt Case/);
        expect(itemCard(KILOWATT)).not.toHaveTextContent(WEAR_PILL);
    });

    it("Should show a wanted agent by its name and rarity in the list view", async () => {
        const user = userEvent.setup();
        await renderWantedItems("?pageSize=72");

        await user.click(screen.getByRole("button", { name: "List view" }));

        expect(itemCard(DARRYL)).toHaveTextContent(`${DARRYL}Superior`);
    });
});
