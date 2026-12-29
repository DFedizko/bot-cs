import { MarketConnectionChangedEvent } from "@/contexts/shared-kernel/events/market-connection-changed.event";
import { CsgSocketFake } from "@/contexts/trading/shared/external/csgoempire/market/csg-socket.fake";
import { MarketConnectionWsController } from "@/contexts/trading/shared/infrastructure/controllers/market-connection.ws-controller";
import { ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { EventBusInMemoryAsync } from "@/packages/external/event-bus/event-bus.in-memory-async";

const ACCOUNT_ID = 303119;
const CHANGE = { accountId: ACCOUNT_ID, at: START_OF_TEST_MS };

let socket: CsgSocketFake;
let announced: unknown[];

describe("MarketConnectionWsController", () => {
    beforeEach(() => {
        socket = new CsgSocketFake(ACCOUNT_ID, "our-account");
        announced = [];
        const bus = new EventBusInMemoryAsync();
        bus.addSubscribers([
            {
                subscribedTo: () => MarketConnectionChangedEvent.EVENT_NAME,
                on: async ({ payload }) => void announced.push(payload),
            },
        ]);
        new MarketConnectionWsController(socket, bus, new ClockFakeAdapter());
    });

    it("Should not call the bot connected before the marketplace knows its account", () => {
        socket.connect();

        expect(announced).toEqual([]);
    });

    it("Should announce the connection once the marketplace knows the account", () => {
        socket.connect();
        socket.emit("identify");

        expect(announced).toEqual([{ ...CHANGE, isConnected: true, attempt: null }]);
    });

    it("Should announce the lost connection and the number of each try", () => {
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
