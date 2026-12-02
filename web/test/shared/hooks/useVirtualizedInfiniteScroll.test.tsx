import { describe, expect, it } from "bun:test";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import { createFakePager } from "./__fakes__/create-fake-pager";
import { renderScrollingList } from "./__builders__/render-scrolling-list";

const TOTAL = 130;
const PAGE_SIZE = 25;
const PAGES_TO_THE_END = 5;
const FIRST_POSITION = 1;
const SECOND_PAGE = 2;
const LAST_OF_FIRST_PAGE = `Item ${PAGE_SIZE - 1}`;

const startList = async (pager = createFakePager({ total: TOTAL, pageSize: PAGE_SIZE })) => {
    const user = userEvent.setup();
    renderScrollingList(pager.fetchPage);
    await screen.findByRole("option", { name: "Item 0", selected: true });
    await user.click(screen.getByRole("listbox"));
    return { user, pager };
};

const selectedPosition = () => screen.getByRole("option", { selected: true }).getAttribute("aria-posinset");

const walkDownPageByPage = (user: UserEvent, pages: number) =>
    Array.from({ length: pages }, (_, page) => (page + FIRST_POSITION) * PAGE_SIZE + FIRST_POSITION).reduce<
        Promise<void>
    >(async (previous, position) => {
        await previous;
        await user.keyboard(`{ArrowDown>${PAGE_SIZE}/}`);
        await waitFor(() => expect(selectedPosition()).toBe(String(position)));
    }, Promise.resolve());

describe("useVirtualizedInfiniteScroll", () => {
    it("Should tell the total of every page", async () => {
        await startList();

        expect(screen.getByRole("status")).toHaveTextContent(String(TOTAL));
    });

    it("Should render only the rows near the screen", async () => {
        await startList();

        expect(screen.getAllByRole("option").length).toBeLessThan(PAGE_SIZE);
    });

    it("Should give each row the item at its place in the whole list", async () => {
        await startList();

        expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(
            screen.getAllByRole("option").map((option) => `Item ${Number(option.getAttribute("aria-posinset")) - 1}`),
        );
    });

    it("Should fetch the next page when the active row moves into it", async () => {
        const { user } = await startList();

        await user.keyboard(`{ArrowDown>${PAGE_SIZE}/}`);

        expect(await screen.findByRole("option", { name: `Item ${PAGE_SIZE}`, selected: true })).toBeInTheDocument();
    });

    it("Should show loading rows where a page is still on its way", async () => {
        const { user, pager } = await startList();
        pager.hold();

        await user.keyboard("{End}");

        expect(await screen.findAllByTestId("loading-row")).not.toHaveLength(0);
    });

    it("Should load the first rows again with Home after walking to the end", async () => {
        const { user } = await startList();
        await walkDownPageByPage(user, PAGES_TO_THE_END);

        await user.keyboard("{Home}");

        expect(await screen.findByRole("option", { name: "Item 0", selected: true })).toBeInTheDocument();
    });

    it("Should start again from the first row when the reset key changes", async () => {
        const { user } = await startList();
        await user.keyboard("{ArrowDown>3/}");

        await user.click(screen.getByRole("button", { name: "Reset" }));

        expect(await screen.findByRole("option", { name: "Item 0", selected: true })).toBeInTheDocument();
    });

    it("Should leave the arrow keys alone while text is being composed", async () => {
        await startList();

        fireEvent.keyDown(screen.getByRole("listbox"), { key: "ArrowDown", isComposing: true });

        expect(screen.getByRole("option", { name: "Item 0" })).toHaveAttribute("aria-selected", "true");
    });

    it("Should select the row under the pointer without scrolling", async () => {
        const { user } = await startList();

        await user.hover(screen.getByRole("option", { name: "Item 2" }));

        expect(screen.getByRole("option", { name: "Item 2" })).toHaveAttribute("aria-selected", "true");
    });

    describe("when a page fails", () => {
        const failOnSecondPage = async () => {
            const pager = createFakePager({ total: TOTAL, pageSize: PAGE_SIZE });
            pager.breakPage(SECOND_PAGE);
            const started = await startList(pager);
            await started.user.keyboard(`{ArrowDown>${PAGE_SIZE}/}`);
            await screen.findAllByRole("alert");
            return started;
        };

        it("Should show an error with a retry where the failed page is", async () => {
            await failOnSecondPage();

            expect(screen.getAllByRole("alert")[0]).toHaveTextContent("Could not load");
        });

        it("Should keep the rows already loaded", async () => {
            await failOnSecondPage();

            expect(screen.getByRole("option", { name: LAST_OF_FIRST_PAGE })).toBeInTheDocument();
        });

        it("Should not ask for the failed page again by itself", async () => {
            const { user, pager } = await failOnSecondPage();

            await user.keyboard("{ArrowUp}{ArrowDown}");

            expect(pager.asked.filter((page) => page === SECOND_PAGE)).toHaveLength(1);
        });

        it("Should load the failed page when asked to retry", async () => {
            const { user, pager } = await failOnSecondPage();
            pager.mend();

            await user.click(screen.getAllByRole("button", { name: "Retry" })[0]);

            expect(await screen.findByRole("option", { name: `Item ${PAGE_SIZE}` })).toBeInTheDocument();
        });
    });
});
