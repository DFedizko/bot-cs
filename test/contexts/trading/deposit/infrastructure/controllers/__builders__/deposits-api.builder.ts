import type { Container } from "inversify";
import { HTTP_SERVER, LOGGER } from "@/packages/external/di/packages.identifiers";
import { freePort } from "@/packages/external/http/__builders__/free-port.builder";
import {
    CANCEL_DEPOSIT_CONTROLLER,
    DEPOSIT_ITEMS_CONTROLLER,
    LIST_DEPOSITS_CONTROLLER,
    LIST_INVENTORY_CONTROLLER,
    SELL_DEPOSIT_NOW_CONTROLLER,
    UPDATE_DEPOSIT_PRICE_CONTROLLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";

type ApiResponse = { status: number; body: string };

export type DepositsApi = {
    send(method: string, path: string, body?: unknown): Promise<ApiResponse>;
};

const DEPOSIT_CONTROLLERS = [
    LIST_INVENTORY_CONTROLLER,
    LIST_DEPOSITS_CONTROLLER,
    DEPOSIT_ITEMS_CONTROLLER,
    UPDATE_DEPOSIT_PRICE_CONTROLLER,
    CANCEL_DEPOSIT_CONTROLLER,
    SELL_DEPOSIT_NOW_CONTROLLER,
];

const JSON_HEADERS = { "content-type": "application/json" };

export const depositsPath = (accountId: number | string): string => `/accounts/${accountId}/deposits`;

export const depositPath = (accountId: number | string, depositId: number | string): string =>
    `${depositsPath(accountId)}/${depositId}`;

export const inventoryPath = (accountId: number | string): string => `/accounts/${accountId}/inventory`;

export const startDepositsApi = async (container: Container): Promise<DepositsApi> => {
    jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    await Promise.all(DEPOSIT_CONTROLLERS.map((id) => container.getAsync(id)));
    const port = freePort();
    container.get(HTTP_SERVER).listen(port);
    return {
        send: async (method, path, body) => {
            const init =
                body === undefined ? { method } : { method, headers: JSON_HEADERS, body: JSON.stringify(body) };
            const response = await fetch(`http://localhost:${port}${path}`, init);
            return { status: response.status, body: await response.text() };
        },
    };
};
