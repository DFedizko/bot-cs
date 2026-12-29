import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CSG_WS_CLIENT, MARKET_CONNECTION } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { CLOCK, ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { MarketConnectionChangedEvent } from "@/contexts/shared-kernel/events/market-connection-changed.event";
import { CsgSocketFake } from "@/contexts/trading/shared/external/csgoempire/market/csg-socket.fake";
import { ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

const ACCOUNT_ID = 303119;
const CHANGE = { accountId: ACCOUNT_ID, at: START_OF_TEST_MS };

let container: Container;
let socket: CsgSocketFake;

const listen = (): unknown[] => {
    const announced: unknown[] = [];
    container.get(ASYNC_EVENT_BUS).addSubscribers([
        {
            subscribedTo: () => MarketConnectionChangedEvent.EVENT_NAME,
            on: async ({ payload }) => void announced.push(payload),
        },
    ]);
    container.get(MARKET_CONNECTION);
    return announced;
};

describe("MarketConnectionWsController", () => {
    beforeEach(() => {
        container = testContainer();
        socket = new CsgSocketFake(ACCOUNT_ID, "our-account");
        container.rebind(CSG_WS_CLIENT).toConstantValue(socket);
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter());
    });

    it("Should not call the bot connected before the marketplace knows its account", () => {
        const announced = listen();

        socket.connect();

        expect(announced).toEqual([]);
    });

    it("Should announce the connection once the marketplace knows the account", () => {
        const announced = listen();

        socket.connect();
        socket.emit("identify");

        expect(announced).toEqual([{ ...CHANGE, isConnected: true, attempt: null }]);
    });

    it("Should announce the lost connection and the number of each try", () => {
        const announced = listen();

        socket.disconnect();
        socket.retry(1);
        socket.retry(2);

        expect(announced).toEqual([
            { ...CHANGE, isConnected: false, attempt: null },
            { ...CHANGE, isConnected: false, attempt: 1 },
            { ...CHANGE, isConnected: false, attempt: 2 },
        ]);
    });
});
