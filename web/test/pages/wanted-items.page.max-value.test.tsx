import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import { mswServer } from "@/__setup__/msw-server";
import { captureBodies } from "./__builders__/capture-bodies";
import { openAddDialog } from "./__builders__/open-add-dialog";
import { renderWantedItems } from "./__builders__/render-wanted-items";

const VANILLA_KARAMBIT = "★ Karambit";
const MAX_VALUE = { name: /^Max value/ };
const LONGEST_AMOUNT = "9,999,999,999,999.99";

const openMaxValue = async (user: UserEvent) => {
    await renderWantedItems();
    const dialog = await openAddDialog(user, "★ karambit", VANILLA_KARAMBIT);
    await user.click(within(dialog).getByRole("radio", { name: "Fixed value" }));
    return { dialog, input: within(dialog).getByRole<HTMLInputElement>("textbox", MAX_VALUE) };
};

describe("WantedItemsPage max value", () => {
    afterEach(() => mswServer.events.removeAllListeners());

    it("Should fill the amount from the right as each digit is typed", async () => {
        const user = userEvent.setup();
        const { input } = await openMaxValue(user);
        const steps: Array<string> = [];

        await user.type(input, "3");
        steps.push(input.value);
        await user.type(input, "0");
        steps.push(input.value);
        await user.type(input, "0");
        steps.push(input.value);

        expect(steps).toEqual(["0.03", "0.30", "3.00"]);
    });

    it("Should remove the last digit on Backspace", async () => {
        const user = userEvent.setup();
        const { input } = await openMaxValue(user);
        await user.type(input, "300");

        await user.keyboard("{Backspace}");

        expect(input).toHaveValue("0.30");
    });

    it("Should empty the field when every digit is erased", async () => {
        const user = userEvent.setup();
        const { input } = await openMaxValue(user);
        await user.type(input, "300");

        await user.keyboard("{Backspace}{Backspace}{Backspace}");

        expect(input).toHaveValue("");
    });

    it("Should ignore letters, signs and separators", async () => {
        const user = userEvent.setup();
        const { input } = await openMaxValue(user);

        await user.type(input, "-1a.2,b5 ");

        expect(input).toHaveValue("1.25");
    });

    it("Should drop leading zeros", async () => {
        const user = userEvent.setup();
        const { input } = await openMaxValue(user);

        await user.type(input, "00042");

        expect(input).toHaveValue("0.42");
    });

    it("Should keep only the digits of a pasted amount", async () => {
        const user = userEvent.setup();
        const { input } = await openMaxValue(user);
        await user.click(input);

        await user.paste("$ 1,234.56 USD");

        expect(input).toHaveValue("1,234.56");
    });

    it("Should replace the amount when everything is selected and a digit is typed", async () => {
        const user = userEvent.setup();
        const { input } = await openMaxValue(user);
        await user.type(input, "12345");

        await user.tripleClick(input);
        await user.keyboard("7");

        expect(input).toHaveValue("0.07");
    });

    it("Should stop taking digits past the longest safe amount", async () => {
        const user = userEvent.setup();
        const { input } = await openMaxValue(user);

        await user.type(input, "9".repeat(20));

        expect(input).toHaveValue(LONGEST_AMOUNT);
    });

    it("Should refuse a very long paste that goes past the longest safe amount", async () => {
        const user = userEvent.setup();
        const { input } = await openMaxValue(user);
        await user.type(input, "42");

        await user.paste("1".repeat(40));

        expect(input).toHaveValue("0.42");
    });

    it("Should keep the caret at the end", async () => {
        const user = userEvent.setup();
        const { input } = await openMaxValue(user);
        await user.type(input, "12345");

        input.setSelectionRange(1, 1);
        await user.keyboard("6");

        expect([input.value, input.selectionStart]).toEqual(["1,234.56", input.value.length]);
    });

    it("Should show the coin mark and no other symbol for coins", async () => {
        const user = userEvent.setup();
        const { dialog } = await openMaxValue(user);

        expect(within(dialog).getByRole("textbox", MAX_VALUE)).toHaveAccessibleName("Max value Coins");
        expect(within(dialog).queryByText("$")).not.toBeInTheDocument();
    });

    it("Should refuse to save when every digit was erased", async () => {
        const user = userEvent.setup();
        const { dialog, input } = await openMaxValue(user);
        const posts = captureBodies("POST");
        await user.type(input, "5{Backspace}");

        await user.click(within(dialog).getByRole("button", { name: "Add wanted item" }));

        expect(within(dialog).getByText("Enter an amount above zero")).toBeInTheDocument();
        expect(posts).toEqual([]);
    });

    it("Should send exactly the minor units shown", async () => {
        const user = userEvent.setup();
        const { dialog, input } = await openMaxValue(user);
        const posts = captureBodies("POST");
        await user.type(input, "123456");

        await user.click(within(dialog).getByRole("button", { name: "Add wanted item" }));

        await waitFor(() => expect(posts.at(0)?.body).toMatchObject({ maxFor: { type: "value", value: 123456 } }));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});
