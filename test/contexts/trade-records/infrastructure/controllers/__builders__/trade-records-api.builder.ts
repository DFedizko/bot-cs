import type { Container } from "inversify";
import { HTTP_SERVER, LOGGER } from "@/packages/external/di/packages.identifiers";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import {
    GET_TRADE_RECORD_CONTROLLER,
    LIST_TRADE_RECORDS_CONTROLLER,
    SET_TRADE_RECORD_COST_CONTROLLER,
    WRITE_TRADE_RECORD_NOTES_CONTROLLER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";

type ApiResponse = { status: number; body: string };

export type TradeRecordsApi = {
    send(method: string, path: string, body?: unknown): Promise<ApiResponse>;
};

const TRADE_RECORD_CONTROLLERS = [
    LIST_TRADE_RECORDS_CONTROLLER,
    GET_TRADE_RECORD_CONTROLLER,
    SET_TRADE_RECORD_COST_CONTROLLER,
    WRITE_TRADE_RECORD_NOTES_CONTROLLER,
];

const JSON_HEADERS = { "content-type": "application/json" };

export const TRADE_RECORDS_PATH = "/trade-records";

export const recordPath = (tradeRecordId: string): string => `${TRADE_RECORDS_PATH}/${tradeRecordId}`;

export const startTradeRecordsApi = async (container: Container): Promise<TradeRecordsApi> => {
    jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    await Promise.all(TRADE_RECORD_CONTROLLERS.map((id) => container.getAsync(id)));
    const port = listenOnAnyPort(container.get(HTTP_SERVER));
    return {
        send: async (method, path, body) => {
            const init =
                body === undefined ? { method } : { method, headers: JSON_HEADERS, body: JSON.stringify(body) };
            const response = await fetch(`http://localhost:${port}${path}`, init);
            return { status: response.status, body: await response.text() };
        },
    };
};
