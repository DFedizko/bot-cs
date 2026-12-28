import { describe, expect, it } from "bun:test";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import { createFakePager } from "./__fakes__/create-fake-pager";
import { renderScrollingList } from "./__builders__/render-scrolling-list";

const TOTAL = 130;
const PAGE_SIZE = 25;
const PAGES_TO_THE_END = 5;
const FIRST_POSITION = 1;
const LAST_ITEM = `Item ${TOTAL - 1}`;
const LONG_TOTAL = 250;
const ROW_HEIGHT = 64;
const TALL_ROW_HEIGHT = 88;
const ROWS_IN_VIEW = 6;
const SEVENTH_PAGE = 7;
const FOURTH_PAGE = 4;
const ROWS_BACK_TO_SECOND_PAGE = 101;
const ROW_ON_SECOND_PAGE = "Item 49";
const ROWS_UP_TO_FOURTH_PAGE = 30;
const LAST_OF_FOURTH_PAGE = "Item 99";
const SECOND_PAGE = 2;
const LAST_OF_FIRST_PAGE = `Item ${PAGE_SIZE - 1}`;

const startList = async (pager = createFakePager({ total: TOTAL, pageSize: PAGE_SIZE })) => {
    const user = userEvent.setup();
    renderScrollingList(pager.fetchPage);
    await screen.findByRole("option", { name: "Item 0", selected: true });
    await user.click(screen.getByRole("listbox"));
    return { user, pager };
};

const visibleRows = () => {
    const firstVisible = Math.floor(screen.getByRole("listbox").scrollTop / ROW_HEIGHT);
    return Array.from({ length: ROWS_IN_VIEW }, (_, offset) => firstVisible + offset);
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

        expect(await screen.findByRole("option", { name: "Other 0", selected: true })).toBeInTheDocument();
    });

    it("Should make room for taller rows when the row height changes", async () => {
        const { user } = await startList();
        const spacer = within(screen.getByRole("listbox")).getByRole("presentation");
        expect(spacer).toHaveStyle({ height: `${TOTAL * ROW_HEIGHT}px` });

        await user.click(screen.getByRole("button", { name: "Taller rows" }));

        expect(spacer).toHaveStyle({ height: `${TOTAL * TALL_ROW_HEIGHT}px` });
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

    it("Should start from the first row again when coming back to an earlier key", async () => {
        const { user } = await startList();
        await user.keyboard("{End}");
        await screen.findByRole("option", { name: LAST_ITEM, selected: true });
        await user.click(screen.getByRole("button", { name: "Reset" }));
        await screen.findByRole("option", { name: "Other 0", selected: true });

        await user.click(screen.getByRole("button", { name: "Back" }));

        expect(await screen.findByRole("option", { name: "Item 0", selected: true })).toBeInTheDocument();
    });

    it("Should never show another key's rows when coming back to an earlier key", async () => {
        const { user } = await startList();
        await user.keyboard("{End}");
        await screen.findByRole("option", { name: LAST_ITEM, selected: true });
        await user.click(screen.getByRole("button", { name: "Reset" }));
        await screen.findByRole("option", { name: "Other 0", selected: true });

        await user.click(screen.getByRole("button", { name: "Back" }));

        expect(screen.queryByRole("option", { name: /Other/ })).not.toBeInTheDocument();
    });

    describe("when a page fails", () => {
        const failOnSecondPage = async () => {
            const pager = createFakePager({ total: TOTAL, pageSize: PAGE_SIZE });
            pager.breakPage(SECOND_PAGE);
            const started = await startList(pager);
            await started.user.keyboard(`{ArrowDown>${PAGE_SIZE}/}`);
            await screen.findByRole("alert");
            return started;
        };

        it("Should show an error with a retry where the failed page is", async () => {
            await failOnSecondPage();

            expect(screen.getByRole("alert")).toHaveTextContent("Could not load");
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

            await user.click(screen.getByRole("button", { name: "Retry" }));

            expect(await screen.findByRole("option", { name: `Item ${PAGE_SIZE}` })).toBeInTheDocument();
        });

        it("Should still load earlier rows after a later page failed", async () => {
            const pager = createFakePager({ total: LONG_TOTAL, pageSize: PAGE_SIZE });
            const { user } = await startList(pager);
            await walkDownPageByPage(user, PAGES_TO_THE_END);
            pager.breakPage(SEVENTH_PAGE);
            await user.keyboard(`{ArrowDown>${PAGE_SIZE}/}`);
            await screen.findByRole("alert");

            await user.keyboard(`{ArrowUp>${ROWS_BACK_TO_SECOND_PAGE}/}`);

            expect(await screen.findByRole("option", { name: ROW_ON_SECOND_PAGE, selected: true })).toBeInTheDocument();
        });

        it("Should show an error with a retry where an earlier page failed", async () => {
            const pager = createFakePager({ total: TOTAL, pageSize: PAGE_SIZE });
            const { user } = await startList(pager);
            await user.keyboard("{End}");
            await screen.findByRole("option", { name: LAST_ITEM, selected: true });
            pager.breakPage(FOURTH_PAGE);

            await user.keyboard(`{ArrowUp>${ROWS_UP_TO_FOURTH_PAGE}/}`);

            expect(await screen.findByRole("alert")).toHaveTextContent("Could not load");
        });

        it("Should show the error of an earlier page inside the view", async () => {
            const pager = createFakePager({ total: TOTAL, pageSize: PAGE_SIZE });
            const { user } = await startList(pager);
            await user.keyboard("{End}");
            await screen.findByRole("option", { name: LAST_ITEM, selected: true });
            pager.breakPage(FOURTH_PAGE);

            await user.keyboard(`{ArrowUp>${ROWS_UP_TO_FOURTH_PAGE}/}`);

            const errorRow = Number((await screen.findByRole("alert")).getAttribute("data-row"));
            expect(visibleRows()).toContain(errorRow);
        });

        it("Should load an earlier failed page when asked to retry", async () => {
            const pager = createFakePager({ total: TOTAL, pageSize: PAGE_SIZE });
            const { user } = await startList(pager);
            await user.keyboard("{End}");
            await screen.findByRole("option", { name: LAST_ITEM, selected: true });
            pager.breakPage(FOURTH_PAGE);
            await user.keyboard(`{ArrowUp>${ROWS_UP_TO_FOURTH_PAGE}/}`);
            await screen.findByRole("alert");
            pager.mend();

            await user.click(screen.getByRole("button", { name: "Retry" }));

            expect(await screen.findByRole("option", { name: LAST_OF_FOURTH_PAGE })).toBeInTheDocument();
        });
    });
});
