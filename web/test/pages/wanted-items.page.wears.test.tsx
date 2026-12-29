import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitForElementToBeRemoved, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mswServer } from "@/__setup__/msw-server";
import { addWantedItemConflictForMock } from "@/features/wanted-items/__mocks__/add-wanted-item-conflict-for.mock";
import { addWantedItemFailureForMock } from "@/features/wanted-items/__mocks__/add-wanted-item-failure-for.mock";
import { findAddedItemsPendingMock } from "@/features/wanted-items/__mocks__/find-added-items-pending.mock";
import { captureBodies } from "./__builders__/capture-bodies";
import { openAddDialog } from "./__builders__/open-add-dialog";
import { renderWantedItems } from "./__builders__/render-wanted-items";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";

const DRAGON_LORE = "AWP | Dragon Lore";
const DRAGON_LORE_FT = `${DRAGON_LORE} (Field-Tested)`;
const DOPPLER_FN = "★ Karambit | Doppler (Factory New) - Ruby";
const VANILLA_KARAMBIT = "★ Karambit";
const WEARS_GROUP = { name: "Wears" };
const MINUS_FIVE = { type: "percentage", value: -5 };

const wearsOf = async (dialog: HTMLElement) => within(dialog).findByRole("group", WEARS_GROUP);

const pressedWears = async (dialog: HTMLElement) =>
    within(await wearsOf(dialog))
        .getAllByRole("button", { pressed: true })
        .map((wear) => wear.textContent);

const pressWear = async (user: ReturnType<typeof userEvent.setup>, dialog: HTMLElement, wear: string) =>
    user.click(within(await wearsOf(dialog)).getByRole("button", { name: wear }));

const postedNames = (posts: ReturnType<typeof captureBodies>) =>
    posts.map(({ body }) => (body as { name: string }).name);

describe("WantedItemsPage add several wears", () => {
    afterEach(() => mswServer.events.removeAllListeners());

    it("Should offer every wear the skin exists in, from the best to the worst", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);

        expect(
            within(await wearsOf(dialog))
                .getAllByRole("button")
                .map((wear) => wear.textContent),
        ).toEqual(["Factory New", "Minimal Wear", "Field-Tested", "Well-Worn", "Battle-Scarred"]);
    });

    it("Should start with the picked item's wear selected", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);

        expect(await pressedWears(dialog)).toEqual(["Field-Tested"]);
    });

    it("Should show no wear picker for an item without wear", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        const dialog = await openAddDialog(user, "★ karambit", VANILLA_KARAMBIT);

        expect(within(dialog).queryByRole("group", WEARS_GROUP)).not.toBeInTheDocument();
    });

    it("Should say how many wanted items it adds", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);
        await pressWear(user, dialog, "Minimal Wear");

        await pressWear(user, dialog, "Well-Worn");

        expect(within(dialog).getByRole("button", { name: "Add 3 wanted items" })).toBeInTheDocument();
    });

    it("Should add one wanted item per selected wear, each with the same max", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const posts = captureBodies("POST");
        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);
        await pressWear(user, dialog, "Minimal Wear");
        await pressWear(user, dialog, "Well-Worn");
        await user.click(within(dialog).getByRole("button", { name: "−5%" }));

        await user.click(within(dialog).getByRole("button", { name: "Add 3 wanted items" }));

        await waitForElementToBeRemoved(dialog);
        expect(posts.map(({ body }) => body)).toEqual(
            ["Minimal Wear", "Field-Tested", "Well-Worn"].map((wear) => ({
                name: `${DRAGON_LORE} (${wear})`,
                maxFor: MINUS_FIVE,
            })),
        );
    });

    it("Should add the picked item when no wear is selected", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const posts = captureBodies("POST");
        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);
        await pressWear(user, dialog, "Field-Tested");

        await user.click(within(dialog).getByRole("button", { name: "Add wanted item" }));

        await waitForElementToBeRemoved(dialog);
        expect(postedNames(posts)).toEqual([DRAGON_LORE_FT]);
    });

    it("Should add every selected wear paused when they shouldn't start enabled", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);
        await pressWear(user, dialog, "Well-Worn");
        await user.click(within(dialog).getByRole("switch", { name: "Start enabled" }));

        await user.click(within(dialog).getByRole("button", { name: "Add 2 wanted items" }));

        expect(await screen.findByRole("article", { name: `${DRAGON_LORE} (Well-Worn)` })).toHaveTextContent("Paused");
        expect(screen.getByRole("article", { name: DRAGON_LORE_FT })).toHaveTextContent("Paused");
    });

    it("Should add the other wears and keep the dialog open when one is already wanted", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        mswServer.use(addWantedItemConflictForMock(`${DRAGON_LORE} (Factory New)`));
        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);
        await pressWear(user, dialog, "Factory New");

        await user.click(within(dialog).getByRole("button", { name: "Add 2 wanted items" }));

        expect(await within(dialog).findByRole("alert")).toHaveTextContent(
            "Added 1 of 2. Factory New: already in your wanted list",
        );
        expect(dialog).toBeInTheDocument();
    });

    it("Should add again only the wears it couldn't add", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        mswServer.use(addWantedItemFailureForMock(`${DRAGON_LORE} (Well-Worn)`));
        const posts = captureBodies("POST");
        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);
        await pressWear(user, dialog, "Well-Worn");
        await user.click(within(dialog).getByRole("button", { name: "Add 2 wanted items" }));

        expect(await within(dialog).findByRole("alert")).toHaveTextContent(
            "Added 1 of 2. Well-Worn: the bot couldn't add it, try again in a moment",
        );
        mswServer.resetHandlers(...mockBotApiMock());
        await user.click(within(dialog).getByRole("button", { name: "Add wanted item" }));

        await waitForElementToBeRemoved(dialog);
        expect(postedNames(posts)).toEqual([
            DRAGON_LORE_FT,
            `${DRAGON_LORE} (Well-Worn)`,
            `${DRAGON_LORE} (Well-Worn)`,
        ]);
    });

    it("Should not add the picked item the user deselected once the other wears are settled", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        mswServer.use(addWantedItemConflictForMock(`${DRAGON_LORE} (Factory New)`));
        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);
        await pressWear(user, dialog, "Field-Tested");
        await pressWear(user, dialog, "Factory New");
        await pressWear(user, dialog, "Well-Worn");

        await user.click(within(dialog).getByRole("button", { name: "Add 2 wanted items" }));

        await within(dialog).findByRole("alert");
        expect(within(dialog).getByRole("button", { name: /^Add/ })).toBeDisabled();
    });

    it("Should name the wear that failed when only one other wear is selected", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        mswServer.use(addWantedItemConflictForMock(`${DRAGON_LORE} (Factory New)`));
        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);
        await pressWear(user, dialog, "Field-Tested");
        await pressWear(user, dialog, "Factory New");

        await user.click(within(dialog).getByRole("button", { name: "Add wanted item" }));

        expect(await within(dialog).findByRole("alert")).toHaveTextContent(
            "Added 0 of 1. Factory New: already in your wanted list",
        );
    });

    it("Should refuse to add again when every selected wear is already wanted", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        mswServer.use(addWantedItemConflictForMock(`${DRAGON_LORE} (Factory New)`));
        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);
        await pressWear(user, dialog, "Factory New");
        await user.click(within(dialog).getByRole("button", { name: "Add 2 wanted items" }));
        await within(dialog).findByRole("alert");

        await pressWear(user, dialog, "Field-Tested");

        expect(within(dialog).getByRole("button", { name: /^Add/ })).toBeDisabled();
    });

    it("Should refresh the wanted items once after adding several wears", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const gets = captureBodies("GET");
        const dialog = await openAddDialog(user, "dragon lore field", DRAGON_LORE_FT);
        await pressWear(user, dialog, "Well-Worn");
        await pressWear(user, dialog, "Minimal Wear");
        const listedBefore = gets.filter(({ path }) => path.endsWith("/wanted-items")).length;

        await user.click(within(dialog).getByRole("button", { name: "Add 3 wanted items" }));

        await waitForElementToBeRemoved(dialog);
        await screen.findByRole("article", { name: `${DRAGON_LORE} (Minimal Wear)` });
        expect(gets.filter(({ path }) => path.endsWith("/wanted-items")).length - listedBefore).toBe(1);
    });

    it("Should not add the item twice when the doppler is already wanted", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const posts = captureBodies("POST");
        mswServer.use(findAddedItemsPendingMock());
        const dialog = await openAddDialog(user, "doppler factory ruby", DOPPLER_FN);

        await user.click(within(dialog).getByRole("button", { name: "Add wanted item" }));

        expect(await within(dialog).findByText("This item is already in your wanted list")).toBeInTheDocument();
        expect(postedNames(posts)).toEqual([DOPPLER_FN]);
    });
});
