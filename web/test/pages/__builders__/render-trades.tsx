import { screen, within } from "@testing-library/react";
import { renderApp } from "@/__builders__/render-app";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import type { MockBotApiData } from "@/shared/adapters/mock-bot-api/create-mock-bot-api-handlers";

export const TRADES_PATH = "/accounts/9000003/trades";
const TRADES_TABLE = { name: "Trades" };
const BODY_GROUP = 1;

export const tradesTable = () => screen.getByRole("table", TRADES_TABLE);

export const bodyRows = () => within(within(tradesTable()).getAllByRole("rowgroup")[BODY_GROUP]).queryAllByRole("row");

export const rowWith = (text: string) => bodyRows().find((row) => row.textContent.includes(text));

export async function renderTrades(search = "", data: MockBotApiData = {}) {
    mswServer.use(...mockBotApiMock(data));
    const rendered = renderApp(`${TRADES_PATH}${search}`);
    await screen.findByRole("table", TRADES_TABLE);
    await screen.findAllByRole("cell");
    return rendered;
}
