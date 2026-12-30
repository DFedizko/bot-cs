import { describe, expect, it } from "bun:test";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { decidedEntry, seenEntry } from "@/features/auctions/__builders__/activity-entries.builder";
import { NOW } from "@/features/auctions/__builders__/auction-times";
import { LINES_LIMIT } from "@/features/auctions/model/activity/lines-limit";
import { cardNames, renderAuctions } from "./__builders__/render-auctions";

const LATEST = { name: "Latest line" };

const seeItems = (count: number, start = 0) =>
    Array.from({ length: count }, (_none, index) =>
        seenEntry({ at: NOW, count: 1, latestName: `Item ${start + index}` }),
    );

const readTexts = () => [...screen.getByRole("log").querySelectorAll("p")].map((line) => line.textContent);

const scrollUp = (log: HTMLElement) => {
    Object.defineProperties(log, {
        scrollHeight: { configurable: true, value: 2_000 },
        clientHeight: { configurable: true, value: 400 },
    });
    log.scrollTop = 300;
    fireEvent.scroll(log);
};

describe("AuctionsPage terminal", () => {
    it("Should write each line in plain words with its time", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(decidedEntry("approved"));

        expect(readTexts()).toHaveLength(1);
        expect(readTexts()[0]).toMatch(/^\d\d:\d\d:\d\dmatchAK-47 \| Vulcan171\.00$/);
    });

    it("Should keep a fixed number of lines after a burst", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(...seeItems(LINES_LIMIT + 300));

        const lines = readTexts();
        expect(lines).toHaveLength(LINES_LIMIT);
        expect(lines.at(-1)).toContain(`Item ${LINES_LIMIT + 299}`);
    });

    it("Should stop following when the person scrolls up, and offer a way back", async () => {
        const user = userEvent.setup();
        const { present, tell } = await renderAuctions();
        present();
        tell(...seeItems(50));
        scrollUp(screen.getByRole("log"));

        tell(...seeItems(5, 50));
        const whileReading = readTexts().length;
        await user.click(screen.getByRole("button", LATEST));

        expect(whileReading).toBe(50);
        expect(readTexts()).toHaveLength(55);
        expect(screen.queryByRole("button", LATEST)).toBeNull();
    });

    it("Should show the latest line when it opens in its own view", async () => {
        const user = userEvent.setup();
        const { present, tell } = await renderAuctions();
        present();
        tell(...seeItems(50));
        const log = screen.getByRole("log");
        Object.defineProperty(log, "scrollHeight", { configurable: true, value: 2_000 });

        await user.click(screen.getByRole("button", { name: "Open terminal" }));

        expect(log.scrollTop).toBe(2_000);
    });

    it("Should follow the latest line again when it is closed and opened", async () => {
        const user = userEvent.setup();
        const { present, tell } = await renderAuctions();
        present();
        tell(...seeItems(50));
        await user.click(screen.getByRole("button", { name: "Open terminal" }));
        scrollUp(screen.getByRole("log"));
        await user.click(screen.getByRole("button", { name: "Close terminal" }));
        tell(...seeItems(5, 50));

        await user.click(screen.getByRole("button", { name: "Open terminal" }));

        expect(readTexts()).toHaveLength(55);
        expect(screen.queryByRole("button", LATEST)).toBeNull();
    });

    it("Should say there are more lines a minute than it keeps", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(...seeItems(LINES_LIMIT + 300));

        expect(screen.getByText(`${LINES_LIMIT}+ lines a minute`)).toBeVisible();
    });

    it("Should open in its own view with the first auction on top, and close with Escape", async () => {
        const user = userEvent.setup();
        const { present, tell } = await renderAuctions();
        present();
        tell(decidedEntry("approved"));

        await user.click(screen.getByRole("button", { name: "Open terminal" }));
        const first = within(screen.getByRole("list", { name: "First auction" }));
        expect(first.getByRole("article", { name: "AK-47 | Vulcan" })).toBeVisible();
        expect(screen.getByRole("button", { name: "Close terminal" })).toHaveFocus();
        await user.keyboard("{Escape}");

        expect(screen.getByRole("button", { name: "Open terminal" })).toHaveFocus();
        expect(cardNames()).toEqual(["AK-47 | Vulcan"]);
    });
});
