import { describe, expect, it } from "bun:test";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { renderApp } from "@/__builders__/render-app";
import { editWantedItemFailureMock } from "@/features/wanted-items/__mocks__/edit-wanted-item-failure.mock";
import { mockWantedItemBuilder } from "@/shared/adapters/mock-bot-api/__builders__/mock-wanted-item.builder";
import { filterInput } from "./__builders__/filter-items";
import { searchCatalog } from "./__builders__/open-add-dialog";
import { openEditDialog } from "./__builders__/open-edit-dialog";

const ACCOUNT_ID = "9000003";
const OTHER_ACCOUNT_ID = "9000004";
const ASIIMOV = "AWP | Asiimov (Factory New)";
const FADE = "AWP | Fade (Factory New)";
const WANTED_ITEMS_ROUTE = "/accounts/$accountId/wanted-items";
const SAVE_FAILED = /The bot couldn't save the changes/;

const renderAccounts = async (search = "") => {
    mswServer.use(
        ...mockBotApiMock({
            wantedItems: {
                [ACCOUNT_ID]: [mockWantedItemBuilder({ name: ASIIMOV })],
                [OTHER_ACCOUNT_ID]: [mockWantedItemBuilder({ name: FADE })],
            },
        }),
    );
    const { router } = renderApp(`/accounts/${ACCOUNT_ID}/wanted-items${search}`);
    await screen.findByRole("article", { name: ASIIMOV });
    const switchAccount = async () => {
        await act(() => router.navigate({ to: WANTED_ITEMS_ROUTE, params: { accountId: OTHER_ACCOUNT_ID } }));
        await screen.findByRole("article", { name: FADE });
    };
    return { switchAccount };
};

const optionOf = (itemName: string) =>
    screen.getAllByRole("option").find((option) => option.getAttribute("data-value") === itemName);

describe("WantedItemsPage account switch", () => {
    it("Should mark the items of the new account only", async () => {
        const user = userEvent.setup();
        const { switchAccount } = await renderAccounts();
        await searchCatalog(user, "awp factory");
        await waitFor(() => expect(optionOf(ASIIMOV)).toHaveAccessibleName(`${ASIIMOV}, added, max −3%`));
        await user.keyboard("{Escape}");
        await switchAccount();

        await searchCatalog(user, "awp factory");

        await waitFor(() => expect(optionOf(FADE)).toHaveAccessibleName(`${FADE}, added, max −3%`));
        expect(optionOf(ASIIMOV)).toHaveAccessibleName(ASIIMOV);
    });

    it("Should start the other account without the filter text", async () => {
        const { switchAccount } = await renderAccounts("?q=asiimov");

        await switchAccount();

        expect(filterInput()).toHaveValue("");
    });

    it("Should forget a failed save of the other account's item", async () => {
        const user = userEvent.setup();
        const { switchAccount } = await renderAccounts();
        mswServer.use(editWantedItemFailureMock());
        const failed = await openEditDialog(user, ASIIMOV);
        await user.click(within(failed).getByRole("button", { name: "−5%" }));
        await user.click(within(failed).getByRole("button", { name: "Save changes" }));
        await within(failed).findByText(SAVE_FAILED);
        await switchAccount();

        const dialog = await openEditDialog(user, FADE);

        expect(within(dialog).queryAllByText(SAVE_FAILED)).toHaveLength(0);
    });
});
