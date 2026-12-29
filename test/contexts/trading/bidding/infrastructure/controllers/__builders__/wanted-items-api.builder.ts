import type { Container } from "inversify";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import {
    ADD_WANTED_ITEM_CONTROLLER,
    EDIT_WANTED_ITEM_CONTROLLER,
    LIST_ACCOUNTS_CONTROLLER,
    LIST_WANTED_ITEMS_CONTROLLER,
    READ_BIDDING_PAUSE_CONTROLLER,
    REMOVE_WANTED_ITEM_CONTROLLER,
    TOGGLE_BIDDING_CONTROLLER,
    TOGGLE_WANTED_ITEM_CONTROLLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";

type ApiResponse = { status: number; body: string };

export type WantedItemsApi = {
    send(method: string, path: string, body?: unknown): Promise<ApiResponse>;
    sendRaw(method: string, path: string, rawBody: string): Promise<ApiResponse>;
};

const WANTED_ITEM_CONTROLLERS = [
    ADD_WANTED_ITEM_CONTROLLER,
    EDIT_WANTED_ITEM_CONTROLLER,
    REMOVE_WANTED_ITEM_CONTROLLER,
    TOGGLE_WANTED_ITEM_CONTROLLER,
    LIST_WANTED_ITEMS_CONTROLLER,
    LIST_ACCOUNTS_CONTROLLER,
    TOGGLE_BIDDING_CONTROLLER,
    READ_BIDDING_PAUSE_CONTROLLER,
];

const JSON_HEADERS = { "content-type": "application/json" };

export const itemPath = (accountId: number | string, itemName: string): string =>
    `/accounts/${accountId}/wanted-items/${encodeURIComponent(itemName)}`;

export const enabledPath = (accountId: number | string, itemName: string): string =>
    `${itemPath(accountId, itemName)}/enabled`;

export const biddingPath = (accountId: number | string): string => `/accounts/${accountId}/bidding`;

export const itemsPath = (accountId: number | string): string => `/accounts/${accountId}/wanted-items`;

export const startWantedItemsApi = async (container: Container): Promise<WantedItemsApi> => {
    await Promise.all(WANTED_ITEM_CONTROLLERS.map((id) => container.getAsync(id)));
    const port = listenOnAnyPort(container.get(HTTP_SERVER));
    const request = async (path: string, init: RequestInit): Promise<ApiResponse> => {
        const response = await fetch(`http://localhost:${port}${path}`, init);
        return { status: response.status, body: await response.text() };
    };
    return {
        send: (method, path, body) =>
            request(
                path,
                body === undefined ? { method } : { method, headers: JSON_HEADERS, body: JSON.stringify(body) },
            ),
        sendRaw: (method, path, rawBody) => request(path, { method, headers: JSON_HEADERS, body: rawBody }),
    };
};
