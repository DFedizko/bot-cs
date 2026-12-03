import { afterEach, describe, expect, it } from "bun:test";
import { waitFor, waitForElementToBeRemoved, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mswServer } from "@/__setup__/msw-server";
import { slowWearsMock } from "@/features/wanted-items/__mocks__/slow-wears.mock";
import { captureBodies } from "./__builders__/capture-bodies";
import { openAddDialog } from "./__builders__/open-add-dialog";
import { renderWantedItems } from "./__builders__/render-wanted-items";

const FADE_MW = "★ Karambit | Fade (Minimal Wear)";
const FADE_FN = "★ Karambit | Fade (Factory New)";
const STATTRAK_FADE_FN = "★ StatTrak™ Karambit | Fade (Factory New)";
const WEARS_GROUP = { name: "Wears" };
const CHECKING_WEARS = "Checking which wears exist…";

const offeredWears = async (dialog: HTMLElement) =>
    within(await within(dialog).findByRole("group", WEARS_GROUP))
        .getAllByRole("button")
        .map((wear) => wear.textContent);

describe("WantedItemsPage add a skin that exists in some wears only", () => {
    afterEach(() => mswServer.events.removeAllListeners());

    it("Should offer only the wears the skin exists in", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        const dialog = await openAddDialog(user, "karambit fade minimal", FADE_MW);

        expect(await offeredWears(dialog)).toEqual(["Factory New", "Minimal Wear"]);
    });

    it("Should add both wears of a skin that exists in two", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const posts = captureBodies("POST");
        const dialog = await openAddDialog(user, "karambit fade minimal", FADE_MW);
        await user.click(
            within(await within(dialog).findByRole("group", WEARS_GROUP)).getByRole("button", { name: "Factory New" }),
        );

        await user.click(within(dialog).getByRole("button", { name: "Add 2 wanted items" }));

        await waitForElementToBeRemoved(dialog);
        expect(posts.map(({ body }) => (body as { name: string }).name)).toEqual([FADE_FN, FADE_MW]);
    });

    it("Should say it is checking the wears until the catalog answers", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        mswServer.use(slowWearsMock());

        const dialog = await openAddDialog(user, "karambit fade minimal", FADE_MW);

        expect(within(dialog).getByRole("status")).toHaveTextContent(CHECKING_WEARS);
    });

    it("Should show no wear picker for a StatTrak™ version that exists in one wear only", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const dialog = await openAddDialog(user, "stattrak karambit fade", STATTRAK_FADE_FN);

        await waitFor(() => expect(within(dialog).queryByRole("status")).toBeNull());

        expect(within(dialog).queryByRole("group", WEARS_GROUP)).not.toBeInTheDocument();
    });
});
