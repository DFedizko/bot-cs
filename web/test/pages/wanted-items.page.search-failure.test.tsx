import { describe, expect, it } from "bun:test";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mswServer } from "@/__setup__/msw-server";
import { catalogPageFailureMock } from "../features/wanted-items/__mocks__/catalog-page-failure.mock";
import { searchCatalog } from "./__builders__/open-add-dialog";
import { renderWantedItems } from "./__builders__/render-wanted-items";

const SECOND_PAGE = "2";
const ROWS_PER_PAGE = 25;
const FIRST_AWP = "AWP | Asiimov (Battle-Scarred)";
const LAST_OF_FIRST_PAGE = "AWP | Fade (Well-Worn)";
const FIRST_OF_SECOND_PAGE = "AWP | Graphite (Battle-Scarred)";

const failOnSecondPage = async () => {
    const user = userEvent.setup();
    await renderWantedItems();
    mswServer.use(catalogPageFailureMock(SECOND_PAGE));
    await searchCatalog(user, "awp");
    await screen.findByRole("option", { name: FIRST_AWP, selected: true });
    await user.keyboard(`{ArrowDown>${ROWS_PER_PAGE}/}`);
    await screen.findAllByRole("alert");
    return user;
};

describe("WantedItemsPage search when a page of results fails", () => {
    it("Should keep the results already loaded", async () => {
        await failOnSecondPage();

        expect(screen.getByRole("option", { name: LAST_OF_FIRST_PAGE })).toBeInTheDocument();
    });

    it("Should say where the results couldn't load", async () => {
        await failOnSecondPage();

        expect(screen.getAllByRole("alert")[0]).toHaveTextContent("These results couldn't load");
    });

    it("Should load them when asked to retry", async () => {
        const user = await failOnSecondPage();

        await user.click(screen.getAllByRole("button", { name: "Retry" })[0]);

        expect(await screen.findByRole("option", { name: FIRST_OF_SECOND_PAGE })).toBeInTheDocument();
    });
});
