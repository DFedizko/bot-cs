import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import { mswServer } from "@/__setup__/msw-server";
import { editWantedItemFailureMock } from "@/features/wanted-items/__mocks__/edit-wanted-item-failure.mock";
import { editWantedItemNotFoundMock } from "@/features/wanted-items/__mocks__/edit-wanted-item-not-found.mock";
import { captureBodies } from "./__builders__/capture-bodies";
import { openEditDialog } from "./__builders__/open-edit-dialog";
import { renderWantedItems } from "./__builders__/render-wanted-items";

const NEWEST_ITEM = "AWP | Asiimov (Factory New)";
const VALUE_ITEM = "StatTrak™ AK-47 | Redline (Factory New)";
const SAVE = { name: "Save changes" };
const PERCENTAGE_INPUT = { name: "Max price vs recommended" };
const VALUE_INPUT = { name: "Max value" };
const WEAR = { name: "Wear" };

const save = async (user: UserEvent, dialog: HTMLElement) => user.click(within(dialog).getByRole("button", SAVE));

const replaceText = async (user: UserEvent, input: HTMLElement, text: string) => {
    await user.clear(input);
    await user.type(input, text);
};

describe("WantedItemsPage edit", () => {
    afterEach(() => mswServer.events.removeAllListeners());

    describe("Prefilled dialog", () => {
        it("Should show the item, fixed, with its current max percentage", async () => {
            const user = userEvent.setup();
            await renderWantedItems();

            const dialog = await openEditDialog(user, NEWEST_ITEM);

            expect(within(dialog).getByRole("region", { name: "Asiimov" })).toHaveTextContent("Factory New");
            expect(within(dialog).queryByRole("combobox")).not.toBeInTheDocument();
            expect(within(dialog).getByRole("textbox", PERCENTAGE_INPUT)).toHaveValue("-3");
        });

        it("Should select the item's wear criterion", async () => {
            const user = userEvent.setup();
            await renderWantedItems();

            const dialog = await openEditDialog(user, NEWEST_ITEM);

            const wear = within(dialog).getByRole("radiogroup", WEAR);
            expect(within(wear).getByRole("radio", { name: "Factory New" })).toBeChecked();
        });

        it("Should show a fixed max value in whole coins", async () => {
            const user = userEvent.setup();
            await renderWantedItems();

            const dialog = await openEditDialog(user, VALUE_ITEM);

            expect(within(dialog).getByRole("radio", { name: "Fixed value" })).toBeChecked();
            expect(within(dialog).getByRole("textbox", VALUE_INPUT)).toHaveValue("88");
        });
    });

    describe("Saving", () => {
        it("Should send only a new max percentage and show it in the list", async () => {
            const user = userEvent.setup();
            await renderWantedItems();
            const patches = captureBodies("PATCH");
            const card = screen.getByRole("article", { name: NEWEST_ITEM });
            const dialog = await openEditDialog(user, NEWEST_ITEM);

            await user.click(within(dialog).getByRole("button", { name: "−5%" }));
            await save(user, dialog);

            await waitFor(() => expect(card).toHaveTextContent("−5%"));
            expect(patches).toEqual([
                {
                    method: "PATCH",
                    path: `/accounts/6528461/wanted-items/${NEWEST_ITEM}`,
                    body: { maxFor: { type: "percentage", value: -5 } },
                },
            ]);
        });

        it("Should switch to a max value in whole coins, sent in coin cents", async () => {
            const user = userEvent.setup();
            await renderWantedItems();
            const patches = captureBodies("PATCH");
            const card = screen.getByRole("article", { name: NEWEST_ITEM });
            const dialog = await openEditDialog(user, NEWEST_ITEM);

            await user.click(within(dialog).getByRole("radio", { name: "Fixed value" }));
            await user.type(within(dialog).getByRole("textbox", VALUE_INPUT), "10");
            await save(user, dialog);

            await waitFor(() => expect(card).toHaveTextContent("10.00"));
            expect(patches.map(({ body }) => body)).toEqual([
                { maxFor: { type: "value", value: 1000, currency: "COIN" } },
            ]);
        });

        it("Should send only the criteria when only the wear changed", async () => {
            const user = userEvent.setup();
            await renderWantedItems();
            const patches = captureBodies("PATCH");
            const dialog = await openEditDialog(user, NEWEST_ITEM);

            await user.click(within(within(dialog).getByRole("radiogroup", WEAR)).getByRole("radio", { name: "Any" }));
            await save(user, dialog);

            await waitFor(() => expect(patches.map(({ body }) => body)).toEqual([{ criteria: [] }]));
        });

        it("Should close without a request when nothing changed", async () => {
            const user = userEvent.setup();
            await renderWantedItems();
            const patches = captureBodies("PATCH");
            const dialog = await openEditDialog(user, VALUE_ITEM);

            await save(user, dialog);

            await waitFor(() => expect(dialog).not.toBeInTheDocument());
            expect(patches).toEqual([]);
        });

        it("Should refuse a max that isn't valid", async () => {
            const user = userEvent.setup();
            await renderWantedItems();
            const patches = captureBodies("PATCH");
            const dialog = await openEditDialog(user, NEWEST_ITEM);
            await replaceText(user, within(dialog).getByRole("textbox", PERCENTAGE_INPUT), "abc");

            await save(user, dialog);

            expect(within(dialog).getByText("Enter a percentage, like −3")).toBeInTheDocument();
            expect(patches).toEqual([]);
        });

        it("Should leave the item as it was when cancelled", async () => {
            const user = userEvent.setup();
            await renderWantedItems();
            const card = screen.getByRole("article", { name: NEWEST_ITEM });
            const dialog = await openEditDialog(user, NEWEST_ITEM);
            await user.click(within(dialog).getByRole("button", { name: "−5%" }));

            await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

            await waitFor(() => expect(dialog).not.toBeInTheDocument());
            expect(card).toHaveTextContent("−3%");
        });
    });

    describe("Errors", () => {
        it("Should say when the item is no longer in the wanted list", async () => {
            const user = userEvent.setup();
            await renderWantedItems();
            mswServer.use(editWantedItemNotFoundMock());
            const dialog = await openEditDialog(user, NEWEST_ITEM);
            await user.click(within(dialog).getByRole("button", { name: "−5%" }));

            await save(user, dialog);

            expect(await within(dialog).findByRole("alert")).toHaveTextContent(
                "This item is no longer in your wanted list",
            );
            expect(within(dialog).getByRole("button", SAVE)).toBeDisabled();
        });

        it("Should say when the bot can't save the changes", async () => {
            const user = userEvent.setup();
            await renderWantedItems();
            mswServer.use(editWantedItemFailureMock());
            const dialog = await openEditDialog(user, NEWEST_ITEM);
            await user.click(within(dialog).getByRole("button", { name: "−5%" }));

            await save(user, dialog);

            expect(await within(dialog).findByRole("alert")).toHaveTextContent("The bot couldn't save the changes");
        });
    });
});
