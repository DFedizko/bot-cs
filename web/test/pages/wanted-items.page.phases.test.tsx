import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitForElementToBeRemoved, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mswServer } from "@/__setup__/msw-server";
import { addWantedItemConflictForMock } from "@/features/wanted-items/__mocks__/add-wanted-item-conflict-for.mock";
import { captureBodies } from "./__builders__/capture-bodies";
import { openAddDialog, searchCatalog } from "./__builders__/open-add-dialog";
import { renderWantedItems } from "./__builders__/render-wanted-items";

const PLAIN_DOPPLER = "★ Karambit | Doppler (Factory New)";
const RUBY = `${PLAIN_DOPPLER} - Ruby`;
const PHASE_ONE = `${PLAIN_DOPPLER} - Phase 1`;
const PHASE_ONE_MW = "★ Karambit | Doppler (Minimal Wear) - Phase 1";
const PHASE_FOUR = `${PLAIN_DOPPLER} - Phase 4`;
const PHASE_FOUR_MW = "★ Karambit | Doppler (Minimal Wear) - Phase 4";
const STATTRAK_PHASE_ONE = "★ StatTrak™ Karambit | Doppler (Factory New) - Phase 1";
const PHASE_ONE_SEARCH = "karambit doppler factory phase 1";
const NEVER_MATCHES = "Never matches";
const SECOND_PAGE = "?page=2";

type User = ReturnType<typeof userEvent.setup>;

const choicesOf = (dialog: HTMLElement, group: "Phases" | "Wears") =>
    within(dialog).findByRole("group", { name: group });

const namesIn = async (dialog: HTMLElement, group: "Phases" | "Wears") =>
    within(await choicesOf(dialog, group))
        .getAllByRole("button")
        .map((choice) => choice.textContent);

const press = async (user: User, dialog: HTMLElement, group: "Phases" | "Wears", name: string) =>
    user.click(within(await choicesOf(dialog, group)).getByRole("button", { name }));

const postedNames = (posts: ReturnType<typeof captureBodies>) =>
    posts.map(({ body }) => (body as { name: string }).name);

describe("WantedItemsPage Doppler phases", () => {
    afterEach(() => mswServer.events.removeAllListeners());

    it("Should offer the phases and the wears the knife exists in, the picked one selected", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        const dialog = await openAddDialog(user, PHASE_ONE_SEARCH, PHASE_ONE);

        expect(await namesIn(dialog, "Phases")).toEqual([
            "Phase 1",
            "Phase 2",
            "Phase 3",
            "Phase 4",
            "Ruby",
            "Sapphire",
            "Black Pearl",
        ]);
        expect(await namesIn(dialog, "Wears")).toEqual(["Factory New", "Minimal Wear"]);
        expect(within(await choicesOf(dialog, "Phases")).getByRole("button", { pressed: true })).toHaveTextContent(
            "Phase 1",
        );
    });

    it("Should add two phases in two wears as four wanted items", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const posts = captureBodies("POST");
        const dialog = await openAddDialog(user, PHASE_ONE_SEARCH, PHASE_ONE);
        await press(user, dialog, "Phases", "Phase 4");
        await press(user, dialog, "Wears", "Minimal Wear");

        await user.click(within(dialog).getByRole("button", { name: "Add 4 wanted items" }));

        await waitForElementToBeRemoved(dialog);
        expect(postedNames(posts)).toEqual([PHASE_ONE, PHASE_ONE_MW, PHASE_FOUR, PHASE_FOUR_MW]);
    });

    it("Should add only StatTrak™ phases of a StatTrak™ knife", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const posts = captureBodies("POST");
        const dialog = await openAddDialog(user, "stattrak doppler factory phase 1", STATTRAK_PHASE_ONE);
        await press(user, dialog, "Phases", "Phase 3");

        await user.click(within(dialog).getByRole("button", { name: "Add 2 wanted items" }));

        await waitForElementToBeRemoved(dialog);
        expect(postedNames(posts)).toEqual([
            STATTRAK_PHASE_ONE,
            "★ StatTrak™ Karambit | Doppler (Factory New) - Phase 3",
        ]);
    });

    it("Should name the phase and wear that is already wanted", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        mswServer.use(addWantedItemConflictForMock(PHASE_FOUR));
        const dialog = await openAddDialog(user, PHASE_ONE_SEARCH, PHASE_ONE);
        await press(user, dialog, "Phases", "Phase 4");

        await user.click(within(dialog).getByRole("button", { name: "Add 2 wanted items" }));

        expect(await within(dialog).findByRole("alert")).toHaveTextContent(
            "Added 1 of 2. Phase 4, Factory New: already in your wanted list",
        );
    });

    it("Should show no phase picker for a finish without phases", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        const dialog = await openAddDialog(user, "karambit fade minimal", "★ Karambit | Fade (Minimal Wear)");

        await choicesOf(dialog, "Wears");
        expect(within(dialog).queryByRole("group", { name: "Phases" })).not.toBeInTheDocument();
    });

    it("Should label each result with its phase", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, PHASE_ONE_SEARCH);

        const result = await screen.findByRole("option", { name: PHASE_ONE });
        expect(within(result).getByText("Phase 1")).toBeInTheDocument();
    });

    it.each(["", "?view=list"])("Should label a wanted item with its phase in the view %p", async (search) => {
        await renderWantedItems(search);

        const item = screen.getByRole("article", { name: RUBY });

        expect(within(item).getByText("Ruby")).toBeInTheDocument();
        expect(item).not.toHaveTextContent(NEVER_MATCHES);
    });

    it.each([SECOND_PAGE, `${SECOND_PAGE}&view=list`])(
        "Should say in %p that a wanted Doppler without a phase never matches",
        async (search) => {
            await renderWantedItems(search);

            expect(await screen.findByRole("article", { name: PLAIN_DOPPLER })).toHaveTextContent(
                "Never matches: remove it and add the phase you want",
            );
        },
    );
});
