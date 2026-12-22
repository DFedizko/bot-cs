import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import { mswServer } from "@/__setup__/msw-server";
import { captureDashboardQueries } from "./__builders__/capture-dashboard-queries";
import { renderDashboard } from "./__builders__/render-dashboard";

const PERIOD = { name: "Period" };
const CUSTOM_DIALOG = { name: "Custom period" };
const APPLY = { name: "Apply" };
const CUSTOM_LINK = "?period=custom&from=2026-12-05T13:00:00.000Z&to=2026-12-10T21:45:00.000Z";

const openCustomPicker = async (user: UserEvent) => {
    await user.click(screen.getByRole("combobox", PERIOD));
    await user.click(await screen.findByRole("option", { name: "Custom" }));
    return screen.findByRole("dialog", CUSTOM_DIALOG);
};

const pickDays = async (user: UserEvent, picker: HTMLElement, first: string, last: string) => {
    await user.click(within(picker).getByRole("button", { name: new RegExp(first) }));
    await user.click(within(picker).getByRole("button", { name: new RegExp(last) }));
};

const typeTime = async (user: UserEvent, field: HTMLElement, time: string) => {
    await user.clear(field);
    await user.type(field, time);
};

describe("DashboardPage custom period", () => {
    afterEach(() => {
        mswServer.events.removeAllListeners();
    });

    it("Should not let the user pick a day after today", async () => {
        const user = userEvent.setup();
        await renderDashboard();

        const picker = await openCustomPicker(user);

        expect(within(picker).getByRole("button", { name: /December 22nd, 2026/ })).toBeDisabled();
    });

    it("Should ask the bot for the chosen days and times", async () => {
        const user = userEvent.setup();
        const queries = captureDashboardQueries("summary");
        await renderDashboard();
        const picker = await openCustomPicker(user);
        await pickDays(user, picker, "December 5th, 2026", "December 10th, 2026");
        await typeTime(user, within(picker).getByLabelText("Start time"), "10:00");
        await typeTime(user, within(picker).getByLabelText("End time"), "18:45");

        await user.click(within(picker).getByRole("button", APPLY));

        await waitFor(() =>
            expect(Object.fromEntries(queries[queries.length - 1] ?? [])).toMatchObject({
                from: "2026-12-05T13:00:00.000Z",
                to: "2026-12-10T21:45:00.000Z",
            }),
        );
    });

    it("Should refuse an end later than now", async () => {
        const user = userEvent.setup();
        await renderDashboard();
        const picker = await openCustomPicker(user);
        await pickDays(user, picker, "December 20th, 2026", "December 21st, 2026");

        await typeTime(user, within(picker).getByLabelText("End time"), "16:00");

        expect(within(picker).getByRole("alert")).toHaveTextContent("The period can't end in the future");
        expect(within(picker).getByRole("button", APPLY)).toBeDisabled();
    });

    it("Should refuse a start after the end", async () => {
        const user = userEvent.setup();
        await renderDashboard();
        const picker = await openCustomPicker(user);
        await pickDays(user, picker, "December 10th, 2026", "December 10th, 2026");
        await typeTime(user, within(picker).getByLabelText("Start time"), "18:00");

        await typeTime(user, within(picker).getByLabelText("End time"), "09:00");

        expect(within(picker).getByRole("alert")).toHaveTextContent("The period can't start after it ends");
    });

    it("Should reopen a custom period from its link and show its range", async () => {
        const queries = captureDashboardQueries("summary");

        await renderDashboard({ search: CUSTOM_LINK });

        expect(Object.fromEntries(queries[queries.length - 1] ?? [])).toMatchObject({
            from: "2026-12-05T13:00:00.000Z",
            to: "2026-12-10T21:45:00.000Z",
        });
        expect(screen.getByText("Dec 5, 10:00 – Dec 10, 18:45")).toBeInTheDocument();
    });

    it("Should fall back to this month for a custom link whose start is after its end", async () => {
        const { router } = await renderDashboard({
            search: "?period=custom&from=2026-12-10T00:00:00.000Z&to=2026-12-05T00:00:00.000Z",
        });

        expect(router.state.location.search).toEqual({});
    });

    it("Should ask for this month for a custom link that starts in the future", async () => {
        const queries = captureDashboardQueries("summary");

        await renderDashboard({ search: "?period=custom&from=2027-01-01T03:00:00.000Z&to=2027-01-05T03:00:00.000Z" });

        expect(queries.map((query) => query.get("from"))).toEqual(["2026-12-01T03:00:00.000Z"]);
    });
});
